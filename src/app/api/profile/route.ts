import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const UpdateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  proficiencyLevel: z.enum(["beginner", "intermediate", "advanced"]),
  preferredDifficulty: z.enum(["beginner", "intermediate", "advanced"]),
  dailyPracticeTargetMinutes: z.number().int().min(5).max(180),
  learningGoals: z.array(z.string().trim().min(1).max(120)).max(8),
  nativeLanguage: z.string().trim().max(60).optional().default(""),
  bio: z.string().trim().max(400).optional().default(""),
  settings: z
    .object({
      voiceAutoSubmit: z.boolean(),
      preferredSpeechRate: z.number().min(0.5).max(2.0),
      showGrammarExplanations: z.boolean(),
      emailReminders: z.boolean(),
    })
    .optional(),
});

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must include at least one letter")
    .regex(/[0-9]/, "Password must include at least one number"),
});

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const db = await getDb();
    const res = await db.query<{
      name: string;
      email: string;
      has_password: boolean;
      proficiency_level: "beginner" | "intermediate" | "advanced";
      preferred_difficulty: "beginner" | "intermediate" | "advanced";
      daily_practice_target_minutes: number;
      learning_goals: string[] | string;
      native_language: string;
      bio: string;
      voice_auto_submit: boolean;
      preferred_speech_rate: number;
      show_grammar_explanations: boolean;
      email_reminders: boolean;
    }>(
      `SELECT u.name, u.email, (u.password_hash IS NOT NULL) AS has_password,
              p.proficiency_level, p.preferred_difficulty,
              p.daily_practice_target_minutes, p.learning_goals,
              p.native_language, p.bio,
              s.voice_auto_submit, s.preferred_speech_rate,
              s.show_grammar_explanations, s.email_reminders
       FROM users u
       JOIN user_profiles p ON p.user_id = u.id
       JOIN user_settings s ON s.user_id = u.id
       WHERE u.id = $1
       LIMIT 1`,
      [user.id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    const row = res.rows[0];
    const goals = Array.isArray(row.learning_goals)
      ? row.learning_goals
      : JSON.parse(String(row.learning_goals || "[]"));

    return NextResponse.json({
      profile: {
        name: row.name,
        email: row.email,
        hasPassword: Boolean(row.has_password),
        proficiencyLevel: row.proficiency_level,
        preferredDifficulty: row.preferred_difficulty,
        dailyPracticeTargetMinutes: Number(row.daily_practice_target_minutes),
        learningGoals: goals,
        nativeLanguage: row.native_language || "",
        bio: row.bio || "",
        settings: {
          voiceAutoSubmit: Boolean(row.voice_auto_submit),
          preferredSpeechRate: Number(row.preferred_speech_rate),
          showGrammarExplanations: Boolean(row.show_grammar_explanations),
          emailReminders: Boolean(row.email_reminders),
        },
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const body = await request.json();
    const input = UpdateProfileSchema.parse(body);

    const db = await getDb();
    await db.transaction(async (tx) => {
      await tx.query("UPDATE users SET name = $1, updated_at = NOW() WHERE id = $2", [
        input.name,
        user.id,
      ]);

      await tx.query(
        `UPDATE user_profiles
         SET proficiency_level = $1,
             preferred_difficulty = $2,
             daily_practice_target_minutes = $3,
             learning_goals = $4::jsonb,
             native_language = $5,
             bio = $6,
             updated_at = NOW()
         WHERE user_id = $7`,
        [
          input.proficiencyLevel,
          input.preferredDifficulty,
          input.dailyPracticeTargetMinutes,
          JSON.stringify(input.learningGoals),
          input.nativeLanguage,
          input.bio,
          user.id,
        ]
      );

      if (input.settings) {
        await tx.query(
          `UPDATE user_settings
           SET voice_auto_submit = $1,
               preferred_speech_rate = $2,
               show_grammar_explanations = $3,
               email_reminders = $4,
               updated_at = NOW()
           WHERE user_id = $5`,
          [
            input.settings.voiceAutoSubmit,
            input.settings.preferredSpeechRate,
            input.settings.showGrammarExplanations,
            input.settings.emailReminders,
            user.id,
          ]
        );
      }
    });

    return NextResponse.json({ message: "Profile and settings saved successfully." });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const body = await request.json();
    const input = ChangePasswordSchema.parse(body);

    const db = await getDb();
    const res = await db.query<{ password_hash: string | null }>(
      "SELECT password_hash FROM users WHERE id = $1 LIMIT 1",
      [user.id]
    );

    const stored = res.rows[0]?.password_hash;
    if (!stored) {
      return NextResponse.json(
        { error: "Password changes are unavailable for Google-only accounts." },
        { status: 400 }
      );
    }

    const matches = await verifyPassword(input.currentPassword, stored);
    if (!matches) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }

    const nextHash = await hashPassword(input.newPassword);
    await db.query("UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2", [
      nextHash,
      user.id,
    ]);

    return NextResponse.json({ message: "Password updated successfully." });
  } catch (err) {
    return handleApiError(err);
  }
}
