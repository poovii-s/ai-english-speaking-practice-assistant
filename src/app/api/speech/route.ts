import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getAIProvider } from "@/lib/ai/provider";
import { buildSpeechGenerationPrompt } from "@/lib/ai/prompts/speechGeneration";
import { SpeechGenerationResponseSchema } from "@/lib/ai/schemas";
import { recordDailyActivity } from "@/lib/db/repositories/statsRepository";
import { checkRateLimit } from "@/lib/auth/rateLimit";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const GenerateSpeechSchema = z.object({
  topic: z.string().trim().min(3, "Topic must be at least 3 characters").max(200),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  durationMinutes: z.number().min(1.5).max(5).default(2.5),
  tone: z.string().trim().min(2).max(60).default("Warm & Professional"),
  autoSave: z.boolean().default(true),
});

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const db = await getDb();
    const res = await db.query<{
      id: string;
      topic: string;
      difficulty: string;
      desired_duration_minutes: number;
      tone: string;
      title: string;
      introduction: string;
      main_content: string;
      conclusion: string;
      vocabulary: unknown;
      useful_phrases: unknown;
      is_saved: boolean;
      created_at: string;
    }>(
      `SELECT id, topic, difficulty, desired_duration_minutes, tone, title,
              introduction, main_content, conclusion, vocabulary, useful_phrases,
              is_saved, created_at
       FROM generated_speeches
       WHERE user_id = $1 AND is_saved = TRUE
       ORDER BY created_at DESC
       LIMIT 30`,
      [user.id]
    );

    const speeches = res.rows.map((r) => ({
      id: r.id,
      topic: r.topic,
      difficulty: r.difficulty,
      durationMinutes: Number(r.desired_duration_minutes),
      tone: r.tone,
      title: r.title,
      introduction: r.introduction,
      mainContent: r.main_content,
      conclusion: r.conclusion,
      importantVocabulary: typeof r.vocabulary === "string" ? JSON.parse(r.vocabulary) : r.vocabulary,
      usefulPhrases:
        typeof r.useful_phrases === "string" ? JSON.parse(r.useful_phrases) : r.useful_phrases,
      isSaved: Boolean(r.is_saved),
      createdAt: r.created_at,
    }));

    return NextResponse.json({ speeches });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const rl = checkRateLimit(`speech-gen:${user.id}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many speech generation requests. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const input = GenerateSpeechSchema.parse(body);

    const provider = getAIProvider();
    const { systemInstruction, userPrompt } = buildSpeechGenerationPrompt({
      topic: input.topic,
      difficulty: input.difficulty,
      durationMinutes: input.durationMinutes,
      tone: input.tone,
    });

    const generated = await provider.generateStructured({
      systemInstruction,
      userPrompt,
      schema: SpeechGenerationResponseSchema,
      temperature: 0.65,
    });

    const db = await getDb();
    const speechId = crypto.randomUUID();

    await db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO generated_speeches (
           id, user_id, topic, difficulty, desired_duration_minutes, tone,
           title, introduction, main_content, conclusion,
           vocabulary, useful_phrases, is_saved
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::jsonb, $13)`,
        [
          speechId,
          user.id,
          input.topic,
          input.difficulty,
          input.durationMinutes,
          input.tone,
          generated.title,
          generated.introduction,
          generated.mainContent,
          generated.conclusion,
          JSON.stringify(generated.importantVocabulary),
          JSON.stringify(generated.usefulPhrases),
          input.autoSave,
        ]
      );

      await recordDailyActivity(tx, user.id, { speechesGenerated: 1 });
    });

    return NextResponse.json(
      {
        speech: {
          id: speechId,
          topic: input.topic,
          difficulty: input.difficulty,
          durationMinutes: input.durationMinutes,
          tone: input.tone,
          ...generated,
          isSaved: input.autoSave,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
