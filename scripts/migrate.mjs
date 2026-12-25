import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";

async function main() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const migrationsDir = path.join(process.cwd(), "src", "lib", "db", "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  if (databaseUrl && !databaseUrl.startsWith("pglite://")) {
    const pool = new Pool({ connectionString: databaseUrl });
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version TEXT PRIMARY KEY,
          applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      for (const file of files) {
        const res = await pool.query("SELECT version FROM schema_migrations WHERE version = $1", [file]);
        if (res.rows.length === 0) {
          const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
          await pool.query(sql);
          await pool.query("INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT DO NOTHING", [file]);
        }
      }
      const applied = await pool.query("SELECT version FROM schema_migrations ORDER BY version");
      console.log("PostgreSQL migrations verified:", applied.rows.map((r) => r.version));
    } finally {
      await pool.end();
    }
  } else {
    const dataDir = databaseUrl?.startsWith("pglite://")
      ? databaseUrl.replace("pglite://", "")
      : process.env.PGLITE_DATA_DIR || path.join(process.cwd(), "data", "pgdata");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const db = new PGlite(dataDir);
    await db.waitReady;
    try {
      await db.exec(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version TEXT PRIMARY KEY,
          applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      for (const file of files) {
        const res = await db.query("SELECT version FROM schema_migrations WHERE version = $1", [file]);
        if (res.rows.length === 0) {
          const sql = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
          await db.exec(sql);
          await db.query("INSERT INTO schema_migrations (version) VALUES ($1) ON CONFLICT DO NOTHING", [file]);
        }
      }
      const applied = await db.query("SELECT version FROM schema_migrations ORDER BY version");
      console.log("Embedded PostgreSQL (PGlite) migrations verified:", applied.rows.map((r) => r.version));
    } finally {
      await db.close();
    }
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
