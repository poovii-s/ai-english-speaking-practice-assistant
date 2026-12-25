import fs from "fs";
import path from "path";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

export interface DatabaseClient {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
  exec(sql: string): Promise<void>;
  transaction<T>(fn: (tx: DatabaseClient) => Promise<T>): Promise<T>;
  driver: "pg" | "pglite";
  close(): Promise<void>;
}

const globalForDb = globalThis as unknown as {
  __dbClientPromise?: Promise<DatabaseClient>;
  __dbMigrationsApplied?: boolean;
};

function createPgClient(connectionString: string): DatabaseClient {
  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes("supabase.co") || process.env.PGSSLMODE === "require"
      ? { rejectUnauthorized: false }
      : undefined,
  });

  return {
    driver: "pg",
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<T>> {
      const res = await pool.query(sql, params);
      return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
    },
    async exec(sql: string): Promise<void> {
      await pool.query(sql);
    },
    async transaction<T>(fn: (tx: DatabaseClient) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const txClient: DatabaseClient = {
          driver: "pg",
          async query<R = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<R>> {
            const res = await client.query(sql, params);
            return { rows: res.rows as R[], rowCount: res.rowCount ?? res.rows.length };
          },
          async exec(sql: string): Promise<void> {
            await client.query(sql);
          },
          async transaction<R>(nestedFn: (tx: DatabaseClient) => Promise<R>): Promise<R> {
            return nestedFn(txClient);
          },
          async close(): Promise<void> {
            // Managed by outer transaction
          },
        };
        const result = await fn(txClient);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    },
    async close(): Promise<void> {
      await pool.end();
    },
  };
}

async function createPgliteClient(dataDir: string): Promise<DatabaseClient> {
  if (dataDir !== "memory://" && !fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const db = dataDir === "memory://" ? new PGlite() : new PGlite(dataDir);
  await db.waitReady;

  const wrap = (executor: Pick<PGlite, "query" | "exec">): DatabaseClient => ({
    driver: "pglite",
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<T>> {
      const res = await executor.query<T>(sql, params);
      return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
    },
    async exec(sql: string): Promise<void> {
      await executor.exec(sql);
    },
    async transaction<T>(fn: (tx: DatabaseClient) => Promise<T>): Promise<T> {
      return db.transaction(async (tx) => {
        return fn(wrap(tx as unknown as Pick<PGlite, "query" | "exec">));
      });
    },
    async close(): Promise<void> {
      await db.close();
    },
  });

  return wrap(db);
}

export async function runMigrations(client: DatabaseClient): Promise<void> {
  await client.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const migrationsDir = path.join(process.cwd(), "src", "lib", "db", "migrations");
  if (!fs.existsSync(migrationsDir)) {
    throw new Error(`Migrations directory not found at ${migrationsDir}`);
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const existing = await client.query<{ version: string }>(
      "SELECT version FROM schema_migrations WHERE version = $1",
      [file]
    );
    if (existing.rows.length === 0) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
      await client.exec(sql);
      await client.query("INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT DO NOTHING", [file]);
    }
  }
}

async function initDatabase(): Promise<DatabaseClient> {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  let client: DatabaseClient;

  if (databaseUrl && !databaseUrl.startsWith("pglite://")) {
    client = createPgClient(databaseUrl);
  } else {
    const customDir = databaseUrl?.startsWith("pglite://")
      ? databaseUrl.replace("pglite://", "")
      : process.env.PGLITE_DATA_DIR || path.join(process.cwd(), "data", "pgdata");
    client = await createPgliteClient(customDir);
  }

  await runMigrations(client);
  return client;
}

export async function getDb(): Promise<DatabaseClient> {
  if (!globalForDb.__dbClientPromise) {
    globalForDb.__dbClientPromise = initDatabase();
  }
  return globalForDb.__dbClientPromise;
}

/**
 * Helper for isolated test databases (in-memory PGlite).
 */
export async function createIsolatedTestDb(): Promise<DatabaseClient> {
  const client = await createPgliteClient("memory://");
  await runMigrations(client);
  return client;
}
