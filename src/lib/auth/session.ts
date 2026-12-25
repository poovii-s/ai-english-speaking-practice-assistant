import crypto from "crypto";
import { cookies } from "next/headers";
import { getDb, type DatabaseClient } from "@/lib/db";
import { generateSecureToken, hashToken } from "./password";

export const SESSION_COOKIE_NAME = "eng_coach_session";
const SESSION_TTL_DAYS = 14;

export interface UserSettingsData {
  voiceAutoSubmit: boolean;
  preferredSpeechRate: number;
  showGrammarExplanations: boolean;
  emailReminders: boolean;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  proficiencyLevel: "beginner" | "intermediate" | "advanced";
  preferredDifficulty: "beginner" | "intermediate" | "advanced";
  dailyPracticeTargetMinutes: number;
  learningGoals: string[];
  settings: UserSettingsData;
}

export async function createSession(userId: string, dbOverride?: DatabaseClient): Promise<{ token: string; expiresAt: Date }> {
  const db = dbOverride ?? (await getDb());
  const token = generateSecureToken(32);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.query(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [crypto.randomUUID(), userId, tokenHash, expiresAt.toISOString()]
  );

  return { token, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function deleteSessionByToken(token: string, dbOverride?: DatabaseClient): Promise<void> {
  const db = dbOverride ?? (await getDb());
  const tokenHash = hashToken(token);
  await db.query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
}

export async function getUserBySessionToken(
  token: string,
  dbOverride?: DatabaseClient
): Promise<AuthenticatedUser | null> {
  if (!token) return null;
  const db = dbOverride ?? (await getDb());
  const tokenHash = hashToken(token);

  const res = await db.query<{
    id: string;
    email: string;
    name: string;
    avatar_url: string | null;
    proficiency_level: "beginner" | "intermediate" | "advanced" | null;
    preferred_difficulty: "beginner" | "intermediate" | "advanced" | null;
    daily_practice_target_minutes: number | null;
    learning_goals: string[] | string | null;
    voice_auto_submit: boolean | null;
    preferred_speech_rate: number | string | null;
    show_grammar_explanations: boolean | null;
    email_reminders: boolean | null;
  }>(
    `SELECT u.id, u.email, u.name, u.avatar_url,
            p.proficiency_level, p.preferred_difficulty,
            p.daily_practice_target_minutes, p.learning_goals,
            st.voice_auto_submit, st.preferred_speech_rate,
            st.show_grammar_explanations, st.email_reminders
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     LEFT JOIN user_profiles p ON p.user_id = u.id
     LEFT JOIN user_settings st ON st.user_id = u.id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );

  if (res.rows.length === 0) return null;
  const row = res.rows[0];
  let parsedGoals: string[] = [];
  if (Array.isArray(row.learning_goals)) {
    parsedGoals = row.learning_goals;
  } else if (typeof row.learning_goals === "string") {
    try {
      parsedGoals = JSON.parse(row.learning_goals);
    } catch {
      parsedGoals = [];
    }
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    proficiencyLevel: row.proficiency_level ?? "beginner",
    preferredDifficulty: row.preferred_difficulty ?? "beginner",
    dailyPracticeTargetMinutes: row.daily_practice_target_minutes ?? 15,
    learningGoals: parsedGoals,
    settings: {
      voiceAutoSubmit: Boolean(row.voice_auto_submit ?? false),
      preferredSpeechRate:
        row.preferred_speech_rate !== null && row.preferred_speech_rate !== undefined
          ? Number(row.preferred_speech_rate)
          : 1.0,
      showGrammarExplanations:
        row.show_grammar_explanations !== null && row.show_grammar_explanations !== undefined
          ? Boolean(row.show_grammar_explanations)
          : true,
      emailReminders: Boolean(row.email_reminders ?? false),
    },
  };
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return getUserBySessionToken(token);
}
