import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { calculateStreak } from "@/lib/db/repositories/statsRepository";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const db = await getDb();

    const [
      practiceSummary,
      grammarHistory,
      vocabCount,
      quizHistory,
      dailyStats,
      conversationCount,
      speechCount,
    ] = await Promise.all([
      db.query<{ total_sessions: string | number; total_seconds: string | number }>(
        "SELECT COUNT(*) AS total_sessions, COALESCE(SUM(duration_seconds), 0) AS total_seconds FROM practice_sessions WHERE user_id = $1",
        [user.id]
      ),
      db.query<{ id: string; error_count: number; created_at: string }>(
        "SELECT id, error_count, created_at FROM grammar_corrections WHERE user_id = $1 ORDER BY created_at ASC LIMIT 30",
        [user.id]
      ),
      db.query<{ total: string | number }>(
        "SELECT COUNT(*) AS total FROM saved_vocabulary WHERE user_id = $1",
        [user.id]
      ),
      db.query<{
        id: string;
        game_type: string;
        score_percentage: number;
        correct_answers: number;
        total_questions: number;
        created_at: string;
      }>(
        "SELECT id, game_type, score_percentage, correct_answers, total_questions, created_at FROM quiz_attempts WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20",
        [user.id]
      ),
      db.query<{
        activity_date: string | Date;
        speaking_sessions_count: number;
        speaking_seconds: number;
        grammar_checks_count: number;
        vocabulary_learned_count: number;
        quizzes_completed_count: number;
        conversations_count: number;
        speeches_generated_count: number;
      }>(
        "SELECT * FROM learning_statistics WHERE user_id = $1 ORDER BY activity_date DESC LIMIT 30",
        [user.id]
      ),
      db.query<{ total: string | number }>(
        "SELECT COUNT(*) AS total FROM conversation_sessions WHERE user_id = $1",
        [user.id]
      ),
      db.query<{ total: string | number }>(
        "SELECT COUNT(*) AS total FROM generated_speeches WHERE user_id = $1",
        [user.id]
      ),
    ]);

    const normalizedDates = dailyStats.rows.map((r) =>
      r.activity_date instanceof Date
        ? r.activity_date.toISOString().slice(0, 10)
        : String(r.activity_date).slice(0, 10)
    );

    const streak = calculateStreak(normalizedDates);
    const statsMap = new Map<string, (typeof dailyStats.rows)[number]>();
    for (const row of dailyStats.rows) {
      const iso =
        row.activity_date instanceof Date
          ? row.activity_date.toISOString().slice(0, 10)
          : String(row.activity_date).slice(0, 10);
      statsMap.set(iso, row);
    }

    const now = new Date();
    const buildSeries = (days: number) => {
      const out = [];
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
        const iso = d.toISOString().slice(0, 10);
        const r = statsMap.get(iso);
        const activities = r
          ? Number(r.speaking_sessions_count) +
            Number(r.grammar_checks_count) +
            Number(r.quizzes_completed_count) +
            Number(r.conversations_count) +
            Number(r.speeches_generated_count)
          : 0;
        out.push({
          date: iso,
          label:
            days <= 7
              ? d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })
              : iso.slice(5),
          speakingMinutes: r ? Math.round((Number(r.speaking_seconds) / 60) * 10) / 10 : 0,
          activitiesCount: activities,
        });
      }
      return out;
    };

    const quizScores = quizHistory.rows.map((q) => Number(q.score_percentage));
    const averageQuizScore =
      quizScores.length > 0
        ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length)
        : null;

    return NextResponse.json({
      summary: {
        totalSpeakingSessions: Number(practiceSummary.rows[0]?.total_sessions ?? 0),
        totalPracticeMinutes:
          Math.round((Number(practiceSummary.rows[0]?.total_seconds ?? 0) / 60) * 10) / 10,
        vocabularyLearned: Number(vocabCount.rows[0]?.total ?? 0),
        totalGrammarChecks: grammarHistory.rows.length,
        averageQuizScore,
        totalQuizzes: quizHistory.rows.length,
        totalConversations: Number(conversationCount.rows[0]?.total ?? 0),
        totalSpeeches: Number(speechCount.rows[0]?.total ?? 0),
        learningStreak: streak,
      },
      weeklyActivity: buildSeries(7),
      monthlyActivity: buildSeries(30),
      grammarTrend: grammarHistory.rows.map((g, idx) => ({
        attempt: idx + 1,
        errorCount: Number(g.error_count),
        date: g.created_at,
      })),
      recentQuizzes: quizHistory.rows,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
