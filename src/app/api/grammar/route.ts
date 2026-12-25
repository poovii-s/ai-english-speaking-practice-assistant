import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { getAIProvider } from "@/lib/ai/provider";
import { buildGrammarCorrectionPrompt } from "@/lib/ai/prompts/grammarCorrection";
import { GrammarCheckResponseSchema } from "@/lib/ai/schemas";
import { recordDailyActivity } from "@/lib/db/repositories/statsRepository";
import { checkRateLimit } from "@/lib/auth/rateLimit";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const GrammarCheckRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(3, "Please enter at least 3 characters to analyze.")
    .max(5000, "Text cannot exceed 5,000 characters."),
});

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const db = await getDb();
    const res = await db.query<{
      id: string;
      original_text: string;
      corrected_text: string;
      error_count: number;
      analysis: unknown;
      created_at: string;
    }>(
      `SELECT id, original_text, corrected_text, error_count, analysis, created_at
       FROM grammar_corrections
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 20`,
      [user.id]
    );

    const history = res.rows.map((r) => ({
      id: r.id,
      originalText: r.original_text,
      correctedText: r.corrected_text,
      errorCount: Number(r.error_count),
      analysis: typeof r.analysis === "string" ? JSON.parse(r.analysis) : r.analysis,
      createdAt: r.created_at,
    }));

    return NextResponse.json({ history });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const rl = checkRateLimit(`grammar:${user.id}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Rate limit exceeded for grammar checks. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { text } = GrammarCheckRequestSchema.parse(body);

    const provider = getAIProvider();
    const { systemInstruction, userPrompt } = buildGrammarCorrectionPrompt({
      text,
      proficiencyLevel: user.proficiencyLevel,
    });

    const result = await provider.generateStructured({
      systemInstruction,
      userPrompt,
      schema: GrammarCheckResponseSchema,
      temperature: 0.2,
    });

    // Guarantee exact original text preservation
    const normalizedResult = {
      ...result,
      originalText: text,
    };

    const db = await getDb();
    const id = crypto.randomUUID();

    await db.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO grammar_corrections (id, user_id, original_text, corrected_text, error_count, analysis)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
        [
          id,
          user.id,
          text,
          normalizedResult.correctedText,
          normalizedResult.errors.length,
          JSON.stringify(normalizedResult),
        ]
      );

      await recordDailyActivity(tx, user.id, { grammarChecks: 1 });
    });

    return NextResponse.json({ id, result: normalizedResult }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
