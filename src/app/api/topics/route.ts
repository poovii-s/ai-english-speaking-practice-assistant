import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { DAILY_TOPICS, TOPIC_CATEGORIES } from "@/data/dailyTopics";
import { getDb } from "@/lib/db";
import { recordDailyActivity } from "@/lib/db/repositories/statsRepository";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const CompleteTopicSchema = z.object({
  topicId: z.string().min(1),
  durationSeconds: z.number().int().min(30).max(3600).default(120),
});

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const db = await getDb();
    const res = await db.query<{ topic_id: string | null }>(
      `SELECT DISTINCT topic_id
       FROM practice_sessions
       WHERE user_id = $1 AND topic_id IS NOT NULL`,
      [user.id]
    );

    const completedTopicIds = res.rows
      .map((r) => r.topic_id)
      .filter((id): id is string => Boolean(id));

    return NextResponse.json({
      categories: TOPIC_CATEGORIES,
      topics: DAILY_TOPICS,
      completedTopicIds,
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
    const input = CompleteTopicSchema.parse(body);

    const topic = DAILY_TOPICS.find((t) => t.id === input.topicId);
    if (!topic) {
      return NextResponse.json({ error: "Speaking topic not found." }, { status: 404 });
    }

    const db = await getDb();
    const sessionId = crypto.randomUUID();

    await db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO practice_sessions (
           id, user_id, topic_id, topic_title, category, difficulty,
           duration_seconds, overall_score, status
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, 'completed')`,
        [
          sessionId,
          user.id,
          topic.id,
          topic.title,
          topic.category,
          topic.difficulty,
          input.durationSeconds,
        ]
      );

      await recordDailyActivity(tx, user.id, {
        speakingSessions: 1,
        speakingSeconds: input.durationSeconds,
      });
    });

    return NextResponse.json({
      sessionId,
      topicId: topic.id,
      message: "Topic marked as completed and saved to your practice history.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
