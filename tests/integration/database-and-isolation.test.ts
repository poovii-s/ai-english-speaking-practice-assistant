import crypto from "crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createIsolatedTestDb, runMigrations, type DatabaseClient } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import {
  createSession,
  deleteSessionByToken,
  getUserBySessionToken,
} from "@/lib/auth/session";
import { recordDailyActivity } from "@/lib/db/repositories/statsRepository";

describe("PostgreSQL Schema, Sessions, Persistence, and User Isolation", () => {
  let db: DatabaseClient;

  beforeAll(async () => {
    db = await createIsolatedTestDb();
  });

  afterAll(async () => {
    await db.close();
  });

  it("runs migrations idempotently without errors", async () => {
    await expect(runMigrations(db)).resolves.toBeUndefined();
    const migrations = await db.query<{ version: string }>(
      "SELECT version FROM schema_migrations"
    );
    expect(migrations.rows.map((r) => r.version)).toContain("001_initial_schema.sql");
  });

  it("isolates user data across users and persists sessions/stats accurately", async () => {
    const userA = crypto.randomUUID();
    const userB = crypto.randomUUID();
    const pwHash = await hashPassword("TestPass123");

    await db.query(
      "INSERT INTO users (id, email, password_hash, name) VALUES ($1, $2, $3, $4)",
      [userA, "alice@example.com", pwHash, "Alice"]
    );
    await db.query(
      "INSERT INTO user_profiles (user_id, proficiency_level, preferred_difficulty) VALUES ($1, 'intermediate', 'intermediate')",
      [userA]
    );
    await db.query(
      "INSERT INTO users (id, email, password_hash, name) VALUES ($1, $2, $3, $4)",
      [userB, "bob@example.com", pwHash, "Bob"]
    );
    await db.query(
      "INSERT INTO user_profiles (user_id, proficiency_level, preferred_difficulty) VALUES ($1, 'beginner', 'beginner')",
      [userB]
    );

    // Session creation & lookup
    const { token } = await createSession(userA, db);
    const authed = await getUserBySessionToken(token, db);
    expect(authed?.id).toBe(userA);
    expect(authed?.proficiencyLevel).toBe("intermediate");

    // Vocabulary saved for Alice must not leak to Bob
    await db.query(
      `INSERT INTO saved_vocabulary (
         id, user_id, word, part_of_speech, meaning, simple_explanation, example_sentence, difficulty
       ) VALUES ($1, $2, 'eloquent', 'adjective', 'Fluent and persuasive', 'Speaking gracefully', 'An eloquent speaker.', 'advanced')`,
      [crypto.randomUUID(), userA]
    );

    const aliceVocab = await db.query("SELECT word FROM saved_vocabulary WHERE user_id = $1", [userA]);
    const bobVocab = await db.query("SELECT word FROM saved_vocabulary WHERE user_id = $1", [userB]);
    expect(aliceVocab.rows).toHaveLength(1);
    expect(bobVocab.rows).toHaveLength(0);

    // Stats upsert accumulates accurately
    await recordDailyActivity(db, userA, { speakingSessions: 1, speakingSeconds: 120 }, "2026-12-23");
    await recordDailyActivity(db, userA, { speakingSessions: 1, speakingSeconds: 60 }, "2026-12-23");

    const stats = await db.query<{ speaking_sessions_count: number; speaking_seconds: number }>(
      "SELECT speaking_sessions_count, speaking_seconds FROM learning_statistics WHERE user_id = $1 AND activity_date = '2026-12-23'",
      [userA]
    );
    expect(Number(stats.rows[0].speaking_sessions_count)).toBe(2);
    expect(Number(stats.rows[0].speaking_seconds)).toBe(180);

    // Session deletion logs out cleanly
    await deleteSessionByToken(token, db);
    expect(await getUserBySessionToken(token, db)).toBeNull();
  });
});
