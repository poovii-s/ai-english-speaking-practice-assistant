import crypto from "crypto";
import type { DatabaseClient } from "@/lib/db";

export interface DailyActivityIncrement {
  speakingSessions?: number;
  speakingSeconds?: number;
  grammarChecks?: number;
  vocabularyLearned?: number;
  quizzesCompleted?: number;
  conversations?: number;
  speechesGenerated?: number;
  performanceScore?: number;
}

export function toIsoDateString(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Atomically upsert daily learning statistics for the authenticated user.
 */
export async function recordDailyActivity(
  db: DatabaseClient,
  userId: string,
  inc: DailyActivityIncrement,
  activityDate: string = toIsoDateString()
): Promise<void> {
  const scoreSum = typeof inc.performanceScore === "number" ? Math.round(inc.performanceScore) : 0;
  const scoreCount = typeof inc.performanceScore === "number" ? 1 : 0;

  await db.query(
    `INSERT INTO learning_statistics (
       id, user_id, activity_date,
       speaking_sessions_count, speaking_seconds, grammar_checks_count,
       vocabulary_learned_count, quizzes_completed_count, conversations_count,
       speeches_generated_count, performance_score_sum, performance_score_count
     ) VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     ON CONFLICT (user_id, activity_date) DO UPDATE SET
       speaking_sessions_count = learning_statistics.speaking_sessions_count + EXCLUDED.speaking_sessions_count,
       speaking_seconds = learning_statistics.speaking_seconds + EXCLUDED.speaking_seconds,
       grammar_checks_count = learning_statistics.grammar_checks_count + EXCLUDED.grammar_checks_count,
       vocabulary_learned_count = learning_statistics.vocabulary_learned_count + EXCLUDED.vocabulary_learned_count,
       quizzes_completed_count = learning_statistics.quizzes_completed_count + EXCLUDED.quizzes_completed_count,
       conversations_count = learning_statistics.conversations_count + EXCLUDED.conversations_count,
       speeches_generated_count = learning_statistics.speeches_generated_count + EXCLUDED.speeches_generated_count,
       performance_score_sum = learning_statistics.performance_score_sum + EXCLUDED.performance_score_sum,
       performance_score_count = learning_statistics.performance_score_count + EXCLUDED.performance_score_count`,
    [
      crypto.randomUUID(),
      userId,
      activityDate,
      inc.speakingSessions ?? 0,
      inc.speakingSeconds ?? 0,
      inc.grammarChecks ?? 0,
      inc.vocabularyLearned ?? 0,
      inc.quizzesCompleted ?? 0,
      inc.conversations ?? 0,
      inc.speechesGenerated ?? 0,
      scoreSum,
      scoreCount,
    ]
  );
}

/**
 * Compute current consecutive-day learning streak from real activity rows.
 */
export function calculateStreak(activeDatesDesc: string[], todayIso: string = toIsoDateString()): number {
  if (activeDatesDesc.length === 0) return 0;

  const uniqueDates = Array.from(new Set(activeDatesDesc)).sort((a, b) => (a > b ? -1 : 1));
  const latest = uniqueDates[0];

  const todayMs = new Date(`${todayIso}T00:00:00Z`).getTime();
  const latestMs = new Date(`${latest}T00:00:00Z`).getTime();
  const diffDays = Math.round((todayMs - latestMs) / (24 * 60 * 60 * 1000));

  // Streak is active only if user practiced today or yesterday
  if (diffDays > 1) return 0;

  let streak = 1;
  for (let i = 1; i < uniqueDates.length; i++) {
    const prevMs = new Date(`${uniqueDates[i - 1]}T00:00:00Z`).getTime();
    const currMs = new Date(`${uniqueDates[i]}T00:00:00Z`).getTime();
    const gap = Math.round((prevMs - currMs) / (24 * 60 * 60 * 1000));
    if (gap === 1) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}
