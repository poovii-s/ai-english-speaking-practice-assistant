import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  PRACTICE_GAMES_META,
  PRACTICE_QUESTIONS_BANK,
} from "@/data/practiceGamesBank";
import { getDb } from "@/lib/db";
import { recordDailyActivity } from "@/lib/db/repositories/statsRepository";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const SubmitGameSchema = z.object({
  gameType: z.enum([
    "vocabulary_quiz",
    "grammar_quiz",
    "fill_in_blanks",
    "sentence_correction",
    "word_meaning_challenge",
  ]),
  difficulty: z.enum(["beginner", "intermediate", "advanced", "all"]).default("all"),
  durationSeconds: z.number().int().min(0).max(3600).default(0),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedIndex: z.number().int().min(0).max(10),
      })
    )
    .min(1, "Submit at least one answer"),
});

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const url = new URL(request.url);
    const gameType = url.searchParams.get("gameType");
    const difficulty = url.searchParams.get("difficulty");

    const filteredQuestions = PRACTICE_QUESTIONS_BANK.filter((q) => {
      if (gameType && q.gameType !== gameType) return false;
      if (difficulty && difficulty !== "all" && q.difficulty !== difficulty) return false;
      return true;
    }).map((q) => ({
      id: q.id,
      gameType: q.gameType,
      difficulty: q.difficulty,
      prompt: q.prompt,
      options: q.options,
    }));

    const db = await getDb();
    const historyRes = await db.query<{
      id: string;
      game_type: string;
      difficulty: string;
      total_questions: number;
      correct_answers: number;
      score_percentage: number;
      created_at: string;
    }>(
      `SELECT id, game_type, difficulty, total_questions, correct_answers, score_percentage, created_at
       FROM quiz_attempts
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 15`,
      [user.id]
    );

    return NextResponse.json({
      games: PRACTICE_GAMES_META,
      questions: filteredQuestions,
      history: historyRes.rows.map((r) => ({
        id: r.id,
        gameType: r.game_type,
        difficulty: r.difficulty,
        totalQuestions: Number(r.total_questions),
        correctAnswers: Number(r.correct_answers),
        scorePercentage: Number(r.score_percentage),
        createdAt: r.created_at,
      })),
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
    const input = SubmitGameSchema.parse(body);

    // Deduplicate question IDs to prevent duplicate scoring abuse
    const seenIds = new Set<string>();
    const results: Array<{
      questionId: string;
      prompt: string;
      selectedIndex: number;
      correctIndex: number;
      isCorrect: boolean;
      explanation: string;
    }> = [];

    for (const ans of input.answers) {
      if (seenIds.has(ans.questionId)) continue;
      seenIds.add(ans.questionId);

      const question = PRACTICE_QUESTIONS_BANK.find(
        (q) => q.id === ans.questionId && q.gameType === input.gameType
      );
      if (!question) {
        return NextResponse.json(
          { error: `Invalid question ID "${ans.questionId}" for ${input.gameType}.` },
          { status: 400 }
        );
      }

      const isCorrect = ans.selectedIndex === question.correctIndex;
      results.push({
        questionId: question.id,
        prompt: question.prompt,
        selectedIndex: ans.selectedIndex,
        correctIndex: question.correctIndex,
        isCorrect,
        explanation: question.explanation,
      });
    }

    if (results.length === 0) {
      return NextResponse.json({ error: "No valid answers provided." }, { status: 400 });
    }

    const totalQuestions = results.length;
    const correctAnswers = results.filter((r) => r.isCorrect).length;
    const scorePercentage = Math.round((correctAnswers / totalQuestions) * 100);
    const storedDifficulty =
      input.difficulty === "all" ? user.proficiencyLevel : input.difficulty;

    const db = await getDb();
    const attemptId = crypto.randomUUID();

    await db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO quiz_attempts (
           id, user_id, game_type, difficulty, total_questions,
           correct_answers, score_percentage, duration_seconds, answers_detail
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)`,
        [
          attemptId,
          user.id,
          input.gameType,
          storedDifficulty,
          totalQuestions,
          correctAnswers,
          scorePercentage,
          input.durationSeconds,
          JSON.stringify(results),
        ]
      );

      await recordDailyActivity(tx, user.id, {
        quizzesCompleted: 1,
        performanceScore: scorePercentage,
      });
    });

    return NextResponse.json(
      {
        attemptId,
        totalQuestions,
        correctAnswers,
        scorePercentage,
        results,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
