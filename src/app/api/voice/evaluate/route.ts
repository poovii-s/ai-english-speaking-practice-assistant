import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getAIProvider } from "@/lib/ai/provider";
import { buildSpeakingFeedbackPrompt } from "@/lib/ai/prompts/speakingFeedback";
import { SpeakingFeedbackResponseSchema } from "@/lib/ai/schemas";
import { recordDailyActivity } from "@/lib/db/repositories/statsRepository";
import { getPronunciationCapability } from "@/lib/speech/pronunciation";
import { checkRateLimit } from "@/lib/auth/rateLimit";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const EvaluateVoiceSchema = z.object({
  topicId: z.string().trim().max(100).optional(),
  topicTitle: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(80).default("General"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  rawTranscript: z.string().trim().max(8000),
  editedTranscript: z
    .string()
    .trim()
    .min(5, "Please speak or enter at least a few words before requesting evaluation.")
    .max(8000),
  durationSeconds: z.number().int().min(1).max(1800),
  recognitionSource: z.enum(["web_speech_api", "gemini_audio", "manual_edit"]).default("web_speech_api"),
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const rl = checkRateLimit(`voice-eval:${user.id}`, 25, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded for AI speaking evaluations. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const input = EvaluateVoiceSchema.parse(body);

    const provider = getAIProvider();
    const { systemInstruction, userPrompt } = buildSpeakingFeedbackPrompt({
      topicTitle: input.topicTitle,
      category: input.category,
      difficulty: input.difficulty,
      transcript: input.editedTranscript,
      durationSeconds: input.durationSeconds,
    });

    const feedback = await provider.generateStructured({
      systemInstruction,
      userPrompt,
      schema: SpeakingFeedbackResponseSchema,
      temperature: 0.35,
    });

    const pronunciationStatus = getPronunciationCapability();
    const db = await getDb();
    const sessionId = crypto.randomUUID();
    const transcriptId = crypto.randomUUID();

    await db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO practice_sessions (
           id, user_id, topic_id, topic_title, category, difficulty,
           duration_seconds, overall_score, status
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'evaluated')`,
        [
          sessionId,
          user.id,
          input.topicId || null,
          input.topicTitle,
          input.category,
          input.difficulty,
          input.durationSeconds,
          feedback.overallScore,
        ]
      );

      await tx.query(
        `INSERT INTO speech_transcripts (
           id, session_id, user_id, raw_transcript, edited_transcript,
           recognition_source, ai_feedback, pronunciation_assessment
         ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb)`,
        [
          transcriptId,
          sessionId,
          user.id,
          input.rawTranscript || input.editedTranscript,
          input.editedTranscript,
          input.recognitionSource,
          JSON.stringify(feedback),
          JSON.stringify({
            available: pronunciationStatus.configured,
            provider: pronunciationStatus.provider,
            limitationNotice: pronunciationStatus.limitationNotice,
          }),
        ]
      );

      await recordDailyActivity(tx, user.id, {
        speakingSessions: 1,
        speakingSeconds: input.durationSeconds,
        performanceScore: feedback.overallScore,
      });
    });

    return NextResponse.json(
      {
        sessionId,
        feedback,
        pronunciation: {
          available: pronunciationStatus.configured,
          provider: pronunciationStatus.provider,
          limitationNotice: pronunciationStatus.limitationNotice,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
