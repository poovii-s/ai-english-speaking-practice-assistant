import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { CONVERSATION_SCENARIOS } from "@/data/conversationScenarios";
import { recordDailyActivity } from "@/lib/db/repositories/statsRepository";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const CreateConversationSchema = z.object({
  scenarioId: z.string().min(1),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
});

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const db = await getDb();
    const res = await db.query<{
      id: string;
      scenario: string;
      difficulty: string;
      title: string;
      created_at: string;
      updated_at: string;
    }>(
      `SELECT id, scenario, difficulty, title, created_at, updated_at
       FROM conversation_sessions
       WHERE user_id = $1
       ORDER BY updated_at DESC
       LIMIT 25`,
      [user.id]
    );

    return NextResponse.json({
      scenarios: CONVERSATION_SCENARIOS,
      sessions: res.rows.map((r) => ({
        id: r.id,
        scenario: r.scenario,
        difficulty: r.difficulty,
        title: r.title,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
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
    const input = CreateConversationSchema.parse(body);

    const scenario = CONVERSATION_SCENARIOS.find((s) => s.id === input.scenarioId);
    if (!scenario) {
      return NextResponse.json({ error: "Conversation scenario not found." }, { status: 404 });
    }

    const difficulty = input.difficulty ?? user.proficiencyLevel;
    const db = await getDb();
    const sessionId = crypto.randomUUID();
    const welcomeId = crypto.randomUUID();

    await db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO conversation_sessions (id, user_id, scenario, difficulty, title)
         VALUES ($1, $2, $3, $4, $5)`,
        [sessionId, user.id, scenario.title, difficulty, `${scenario.title} (${difficulty})`]
      );

      await tx.query(
        `INSERT INTO conversation_messages (id, conversation_id, user_id, role, content, language_feedback)
         VALUES ($1, $2, $3, 'assistant', $4, NULL)`,
        [welcomeId, sessionId, user.id, scenario.openingPrompt]
      );

      await recordDailyActivity(tx, user.id, { conversations: 1 });
    });

    return NextResponse.json(
      {
        session: {
          id: sessionId,
          scenario: scenario.title,
          difficulty,
          title: `${scenario.title} (${difficulty})`,
        },
        messages: [
          {
            id: welcomeId,
            role: "assistant",
            content: scenario.openingPrompt,
            languageFeedback: null,
          },
        ],
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
