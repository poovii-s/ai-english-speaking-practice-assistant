import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { DAILY_VOCABULARY_SEED } from "@/data/vocabularySeed";
import { recordDailyActivity } from "@/lib/db/repositories/statsRepository";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const SaveVocabularySchema = z.object({
  word: z.string().trim().min(1).max(80),
  partOfSpeech: z.string().trim().min(1).max(40).default("noun"),
  meaning: z.string().trim().min(2).max(400),
  simpleExplanation: z.string().trim().min(2).max(400),
  exampleSentence: z.string().trim().min(2).max(400),
  synonyms: z.array(z.string().trim().min(1).max(60)).max(8).default([]),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
});

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const db = await getDb();
    const res = await db.query<{
      id: string;
      word: string;
      part_of_speech: string;
      meaning: string;
      simple_explanation: string;
      example_sentence: string;
      synonyms: unknown;
      difficulty: string;
      is_favorite: boolean;
      mastery_level: number;
      last_reviewed_at: string | null;
      created_at: string;
    }>(
      `SELECT id, word, part_of_speech, meaning, simple_explanation, example_sentence,
              synonyms, difficulty, is_favorite, mastery_level, last_reviewed_at, created_at
       FROM saved_vocabulary
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [user.id]
    );

    const savedWords = res.rows.map((r) => ({
      id: r.id,
      word: r.word,
      partOfSpeech: r.part_of_speech,
      meaning: r.meaning,
      simpleExplanation: r.simple_explanation,
      exampleSentence: r.example_sentence,
      synonyms: typeof r.synonyms === "string" ? JSON.parse(r.synonyms) : r.synonyms,
      difficulty: r.difficulty,
      isFavorite: Boolean(r.is_favorite),
      masteryLevel: Number(r.mastery_level),
      lastReviewedAt: r.last_reviewed_at,
      createdAt: r.created_at,
    }));

    return NextResponse.json({
      dailyVocabulary: DAILY_VOCABULARY_SEED,
      savedWords,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const body = await request.json();
    const input = SaveVocabularySchema.parse(body);
    const normalizedWord = input.word.toLowerCase();

    const db = await getDb();
    const existing = await db.query<{ id: string }>(
      "SELECT id FROM saved_vocabulary WHERE user_id = $1 AND LOWER(word) = $2 LIMIT 1",
      [user.id, normalizedWord]
    );

    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: `"${input.word}" is already in your personal vocabulary collection.` },
        { status: 409 }
      );
    }

    const id = crypto.randomUUID();
    await db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO saved_vocabulary (
           id, user_id, word, part_of_speech, meaning, simple_explanation,
           example_sentence, synonyms, difficulty, is_favorite, mastery_level
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, TRUE, 1)`,
        [
          id,
          user.id,
          input.word,
          input.partOfSpeech,
          input.meaning,
          input.simpleExplanation,
          input.exampleSentence,
          JSON.stringify(input.synonyms),
          input.difficulty,
        ]
      );

      await recordDailyActivity(tx, user.id, { vocabularyLearned: 1 });
    });

    return NextResponse.json(
      {
        word: {
          id,
          ...input,
          isFavorite: true,
          masteryLevel: 1,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
