import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const db = await getDb();
    const res = await db.query<{
      id: string;
      topic_id: string | null;
      topic_title: string;
      category: string;
      difficulty: string;
      duration_seconds: number;
      overall_score: number | null;
      status: string;
      created_at: string;
      edited_transcript: string | null;
      recognition_source: string | null;
      ai_feedback: unknown;
      pronunciation_assessment: unknown;
    }>(
      `SELECT ps.id, ps.topic_id, ps.topic_title, ps.category, ps.difficulty,
              ps.duration_seconds, ps.overall_score, ps.status, ps.created_at,
              st.edited_transcript, st.recognition_source, st.ai_feedback, st.pronunciation_assessment
       FROM practice_sessions ps
       LEFT JOIN speech_transcripts st ON st.session_id = ps.id
       WHERE ps.user_id = $1
       ORDER BY ps.created_at DESC
       LIMIT 25`,
      [user.id]
    );

    const sessions = res.rows.map((r) => ({
      id: r.id,
      topicId: r.topic_id,
      topicTitle: r.topic_title,
      category: r.category,
      difficulty: r.difficulty,
      durationSeconds: Number(r.duration_seconds),
      overallScore: r.overall_score !== null ? Number(r.overall_score) : null,
      status: r.status,
      createdAt: r.created_at,
      transcript: r.edited_transcript || "",
      recognitionSource: r.recognition_source || "manual_edit",
      feedback: typeof r.ai_feedback === "string" ? JSON.parse(r.ai_feedback) : r.ai_feedback,
      pronunciation:
        typeof r.pronunciation_assessment === "string"
          ? JSON.parse(r.pronunciation_assessment)
          : r.pronunciation_assessment,
    }));

    return NextResponse.json({ sessions });
  } catch (err) {
    return handleApiError(err);
  }
}
