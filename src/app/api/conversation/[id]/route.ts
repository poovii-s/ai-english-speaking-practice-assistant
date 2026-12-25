import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getAIProvider } from "@/lib/ai/provider";
import { buildConversationPrompt } from "@/lib/ai/prompts/conversationAssistant";
import { ConversationResponseSchema, type DifficultyLevel } from "@/lib/ai/schemas";
import { checkRateLimit } from "@/lib/auth/rateLimit";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const SendMessageSchema = z.object({
  message: z.string().trim().min(1, "Message cannot be empty").max(2000),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const { id } = await context.params;
    const db = await getDb();

    const sessionRes = await db.query<{
      id: string;
      scenario: string;
      difficulty: DifficultyLevel;
      title: string;
    }>(
      "SELECT id, scenario, difficulty, title FROM conversation_sessions WHERE id = $1 AND user_id = $2 LIMIT 1",
      [id, user.id]
    );

    if (sessionRes.rows.length === 0) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    const msgRes = await db.query<{
      id: string;
      role: "user" | "assistant";
      content: string;
      language_feedback: unknown;
      created_at: string;
    }>(
      `SELECT id, role, content, language_feedback, created_at
       FROM conversation_messages
       WHERE conversation_id = $1 AND user_id = $2
       ORDER BY created_at ASC`,
      [id, user.id]
    );

    return NextResponse.json({
      session: sessionRes.rows[0],
      messages: msgRes.rows.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        languageFeedback:
          typeof m.language_feedback === "string"
            ? JSON.parse(m.language_feedback)
            : m.language_feedback,
        createdAt: m.created_at,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const rl = checkRateLimit(`conv:${user.id}`, 40, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded for conversation messages. Please wait a moment." },
        { status: 429 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const { message } = SendMessageSchema.parse(body);

    const db = await getDb();
    const sessionRes = await db.query<{
      id: string;
      scenario: string;
      difficulty: DifficultyLevel;
    }>(
      "SELECT id, scenario, difficulty FROM conversation_sessions WHERE id = $1 AND user_id = $2 LIMIT 1",
      [id, user.id]
    );

    if (sessionRes.rows.length === 0) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    const session = sessionRes.rows[0];
    const historyRes = await db.query<{ role: "user" | "assistant"; content: string }>(
      `SELECT role, content
       FROM conversation_messages
       WHERE conversation_id = $1 AND user_id = $2
       ORDER BY created_at ASC`,
      [id, user.id]
    );

    const provider = getAIProvider();
    const { systemInstruction, userPrompt } = buildConversationPrompt({
      scenario: session.scenario,
      difficulty: session.difficulty,
      userMessage: message,
      history: historyRes.rows,
    });

    const aiResponse = await provider.generateStructured({
      systemInstruction,
      userPrompt,
      schema: ConversationResponseSchema,
      temperature: 0.6,
    });

    const assistantText = `${aiResponse.reply} ${aiResponse.followUpQuestion}`.trim();
    const feedbackPayload =
      aiResponse.gentleCorrection || aiResponse.betterExpressions.length > 0
        ? {
            gentleCorrection: aiResponse.gentleCorrection,
            betterExpressions: aiResponse.betterExpressions,
          }
        : null;

    const userMsgId = crypto.randomUUID();
    const assistantMsgId = crypto.randomUUID();

    await db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO conversation_messages (id, conversation_id, user_id, role, content, language_feedback)
         VALUES ($1, $2, $3, 'user', $4, NULL)`,
        [userMsgId, id, user.id, message]
      );

      await tx.query(
        `INSERT INTO conversation_messages (id, conversation_id, user_id, role, content, language_feedback)
         VALUES ($1, $2, $3, 'assistant', $4, $5::jsonb)`,
        [
          assistantMsgId,
          id,
          user.id,
          assistantText,
          feedbackPayload ? JSON.stringify(feedbackPayload) : null,
        ]
      );

      await tx.query("UPDATE conversation_sessions SET updated_at = NOW() WHERE id = $1", [id]);
    });

    return NextResponse.json({
      userMessage: { id: userMsgId, role: "user", content: message, languageFeedback: null },
      assistantMessage: {
        id: assistantMsgId,
        role: "assistant",
        content: assistantText,
        languageFeedback: feedbackPayload,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const { id } = await context.params;
    const db = await getDb();
    const res = await db.query<{ id: string }>(
      "DELETE FROM conversation_sessions WHERE id = $1 AND user_id = $2 RETURNING id",
      [id, user.id]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
