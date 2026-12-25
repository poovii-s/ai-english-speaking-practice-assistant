import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { createSession, setSessionCookie } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rateLimit";
import { getClientIp, handleApiError } from "@/lib/api/helpers";

const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address").max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must include at least one letter")
    .regex(/[0-9]/, "Password must include at least one number"),
  proficiencyLevel: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`register:${ip}`, 15, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const input = RegisterSchema.parse(body);
    const emailNormalized = input.email.toLowerCase();

    const db = await getDb();
    const existing = await db.query<{ id: string }>(
      "SELECT id FROM users WHERE email = $1 LIMIT 1",
      [emailNormalized]
    );
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(input.password);

    await db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO users (id, email, password_hash, name)
         VALUES ($1, $2, $3, $4)`,
        [userId, emailNormalized, passwordHash, input.name]
      );

      await tx.query(
        `INSERT INTO user_profiles (user_id, proficiency_level, preferred_difficulty, daily_practice_target_minutes, learning_goals)
         VALUES ($1, $2, $2, 15, '["Improve speaking fluency"]'::jsonb)`,
        [userId, input.proficiencyLevel]
      );

      await tx.query(
        `INSERT INTO user_settings (user_id) VALUES ($1)`,
        [userId]
      );
    });

    const { token, expiresAt } = await createSession(userId, db);
    await setSessionCookie(token, expiresAt);

    return NextResponse.json(
      {
        user: {
          id: userId,
          email: emailNormalized,
          name: input.name,
          proficiencyLevel: input.proficiencyLevel,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
