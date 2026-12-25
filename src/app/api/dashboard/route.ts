import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { calculateStreak } from "@/lib/db/repositories/statsRepository";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";
import { DAILY_TOPICS } from "@/data/dailyTopics";
import { getAIProvider, isAIConfigured } from "@/lib/ai/provider";
import { buildLearningRecommendationsPrompt } from "@/lib/ai/prompts/learningRecommendations";
import { LearningRecommendationsResponseSchema } from "@/lib/ai/schemas";

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const db = await getDb();

    const [practiceAgg, vocabAgg, quizAgg, grammarAgg, recentPractice, recentGrammar, recentQuizzes, statsRows] =
      await Promise.all([
        db.query<{
          session_count: string | number;
          total_seconds: string | number;
          avg_score: string | number | null;
        }>(
          `SELECT COUNT(*) AS session_count,
                  COALESCE(SUM(duration_seconds), 0) AS total_seconds,
                  AVG(overall_score) FILTER (WHERE overall_score IS NOT NULL) AS avg_score
           FROM practice_sessions
           WHERE user_id = $1`,
          [user.id]
        ),
        db.query<{ vocab_count: string | number }>(
          "SELECT COUNT(*) AS vocab_count FROM saved_vocabulary WHERE user_id = $1",
          [user.id]
        ),
        db.query<{ avg_quiz: string | number | null; quiz_count: string | number }>(
          "SELECT AVG(score_percentage) AS avg_quiz, COUNT(*) AS quiz_count FROM quiz_attempts WHERE user_id = $1",
          [user.id]
        ),
        db.query<{ grammar_count: string | number }>(
          "SELECT COUNT(*) AS grammar_count FROM grammar_corrections WHERE user_id = $1",
          [user.id]
        ),
        db.query<{
          id: string;
          topic_title: string;
          category: string;
          overall_score: number | null;
          duration_seconds: number;
          created_at: string;
        }>(
          `SELECT id, topic_title, category, overall_score, duration_seconds, created_at
           FROM practice_sessions
           WHERE user_id = $1
           ORDER BY created_at DESC
           LIMIT 5`,
          [user.id]
        ),
        db.query<{ id: string; original_text: string; error_count: number; created_at: string }>(
          `SELECT id, original_text, error_count, created_at
           FROM grammar_corrections
           WHERE user_id = $1
           ORDER BY created_at DESC
           LIMIT 3`,
          [user.id]
        ),
        db.query<{ id: string; game_type: string; score_percentage: number; created_at: string }>(
          `SELECT id, game_type, score_percentage, created_at
           FROM quiz_attempts
           WHERE user_id = $1
           ORDER BY created_at DESC
           LIMIT 3`,
          [user.id]
        ),
        db.query<{
          activity_date: string | Date;
          speaking_seconds: number;
          speaking_sessions_count: number;
          grammar_checks_count: number;
          quizzes_completed_count: number;
          conversations_count: number;
        }>(
          `SELECT activity_date, speaking_seconds, speaking_sessions_count,
                  grammar_checks_count, quizzes_completed_count, conversations_count
           FROM learning_statistics
           WHERE user_id = $1
           ORDER BY activity_date DESC
           LIMIT 30`,
          [user.id]
        ),
      ]);

    const normalizedDates = statsRows.rows.map((r) =>
      r.activity_date instanceof Date
        ? r.activity_date.toISOString().slice(0, 10)
        : String(r.activity_date).slice(0, 10)
    );
    const streak = calculateStreak(normalizedDates);

    // Build exact last 7 days series (real stored activity, 0 for inactive days)
    const statsByDate = new Map<string, (typeof statsRows.rows)[number]>();
    for (const row of statsRows.rows) {
      const iso =
        row.activity_date instanceof Date
          ? row.activity_date.toISOString().slice(0, 10)
          : String(row.activity_date).slice(0, 10);
      statsByDate.set(iso, row);
    }

    const weeklyProgress: Array<{
      date: string;
      label: string;
      speakingMinutes: number;
      activitiesCount: number;
    }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
      const iso = d.toISOString().slice(0, 10);
      const row = statsByDate.get(iso);
      const label = d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
      weeklyProgress.push({
        date: iso,
        label,
        speakingMinutes: row ? Math.round((Number(row.speaking_seconds) / 60) * 10) / 10 : 0,
        activitiesCount: row
          ? Number(row.speaking_sessions_count) +
            Number(row.grammar_checks_count) +
            Number(row.quizzes_completed_count) +
            Number(row.conversations_count)
          : 0,
      });
    }

    const todayIso = now.toISOString().slice(0, 10);
    const todayStats = statsByDate.get(todayIso);
    const todaySpeakingMinutes = todayStats
      ? Math.round((Number(todayStats.speaking_seconds) / 60) * 10) / 10
      : 0;

    const totalSessions = Number(practiceAgg.rows[0]?.session_count ?? 0);
    const totalSeconds = Number(practiceAgg.rows[0]?.total_seconds ?? 0);
    const totalMinutes = Math.round((totalSeconds / 60) * 10) / 10;
    const avgSpeaking = practiceAgg.rows[0]?.avg_score
      ? Math.round(Number(practiceAgg.rows[0].avg_score))
      : null;
    const avgQuiz = quizAgg.rows[0]?.avg_quiz ? Math.round(Number(quizAgg.rows[0].avg_quiz)) : null;

    // Combine speaking & quiz performance if available; null when no scored activities exist
    let averagePerformance: number | null = null;
    if (avgSpeaking !== null && avgQuiz !== null) {
      averagePerformance = Math.round((avgSpeaking + avgQuiz) / 2);
    } else if (avgSpeaking !== null) {
      averagePerformance = avgSpeaking;
    } else if (avgQuiz !== null) {
      averagePerformance = avgQuiz;
    }

    const recentActivities = [
      ...recentPractice.rows.map((p) => ({
        id: `voice-${p.id}`,
        type: "voice" as const,
        title: `Voice Practice: ${p.topic_title}`,
        subtitle: p.overall_score !== null ? `Score ${p.overall_score}%` : `${p.duration_seconds}s recorded`,
        createdAt: p.created_at,
      })),
      ...recentGrammar.rows.map((g) => ({
        id: `grammar-${g.id}`,
        type: "grammar" as const,
        title: "Grammar Check",
        subtitle: `${g.error_count} issue${g.error_count === 1 ? "" : "s"} identified`,
        createdAt: g.created_at,
      })),
      ...recentQuizzes.rows.map((q) => ({
        id: `quiz-${q.id}`,
        type: "quiz" as const,
        title: `Game: ${q.game_type.replaceAll("_", " ")}`,
        subtitle: `Score ${q.score_percentage}%`,
        createdAt: q.created_at,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6);

    const levelTopics = DAILY_TOPICS.filter((t) => t.difficulty === user.proficiencyLevel).slice(0, 2);
    const deterministicRecommendations = [
      ...levelTopics.map((topic) => ({
        title: topic.title,
        module: "voice-practice" as const,
        description: topic.description,
        badge: `${topic.category} • ${topic.estimatedMinutes} min`,
        href: `/voice-practice?topic=${encodeURIComponent(topic.id)}`,
      })),
      {
        title:
          Number(grammarAgg.rows[0]?.grammar_count ?? 0) === 0
            ? "Run Your First Grammar Check"
            : "Practice Sentence Correction Game",
        module: Number(grammarAgg.rows[0]?.grammar_count ?? 0) === 0 ? "grammar-checker" : "games",
        description:
          Number(grammarAgg.rows[0]?.grammar_count ?? 0) === 0
            ? "Paste a short paragraph to receive detailed error explanations and natural alternatives."
            : "Test your error-spotting speed with interactive grammar & correction challenges.",
        badge: "Recommended",
        href: Number(grammarAgg.rows[0]?.grammar_count ?? 0) === 0 ? "/grammar-checker" : "/games",
      },
    ];

    let recommendedExercises = deterministicRecommendations;
    let recommendationSource: "ai" | "deterministic" = "deterministic";
    let recommendationFocusSummary: string | null = null;

    if (isAIConfigured()) {
      try {
        const provider = getAIProvider();
        const { systemInstruction, userPrompt } = buildLearningRecommendationsPrompt({
          proficiencyLevel: user.proficiencyLevel,
          learningGoals: user.learningGoals,
          totalSpeakingSessions: totalSessions,
          totalGrammarChecks: Number(grammarAgg.rows[0]?.grammar_count ?? 0),
          savedVocabularyCount: Number(vocabAgg.rows[0]?.vocab_count ?? 0),
          averageQuizScore: avgQuiz,
          recentTopics: recentPractice.rows.map((p) => p.topic_title),
        });

        const aiRecs = await provider.generateStructured({
          systemInstruction,
          userPrompt,
          schema: LearningRecommendationsResponseSchema,
          temperature: 0.4,
        });

        recommendedExercises = aiRecs.recommendations.map((rec) => ({
          title: rec.title,
          module: rec.module,
          description: rec.reason,
          badge: `${rec.actionLabel} • ${rec.estimatedMinutes} min`,
          href: `/${rec.module}`,
        }));
        recommendationSource = "ai";
        recommendationFocusSummary = aiRecs.focusSummary;
      } catch {
        // Gracefully fall back to deterministic recommendations if AI fails or rate limits
        recommendedExercises = deterministicRecommendations;
        recommendationSource = "deterministic";
        recommendationFocusSummary = null;
      }
    }

    return NextResponse.json({
      user: {
        name: user.name,
        proficiencyLevel: user.proficiencyLevel,
        dailyGoalMinutes: user.dailyPracticeTargetMinutes,
      },
      stats: {
        totalPracticeSessions: totalSessions,
        totalSpeakingMinutes: totalMinutes,
        todaySpeakingMinutes,
        learningStreak: streak,
        vocabularyWordsLearned: Number(vocabAgg.rows[0]?.vocab_count ?? 0),
        averagePerformance,
        totalGrammarChecks: Number(grammarAgg.rows[0]?.grammar_count ?? 0),
        totalQuizzesCompleted: Number(quizAgg.rows[0]?.quiz_count ?? 0),
      },
      weeklyProgress,
      recentActivities,
      recommendedExercises,
      recommendationSource,
      recommendationFocusSummary,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
