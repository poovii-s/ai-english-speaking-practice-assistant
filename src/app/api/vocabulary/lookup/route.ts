import { NextResponse } from "next/server";
import { z } from "zod";
import { getAIProvider } from "@/lib/ai/provider";
import { buildVocabularyLookupPrompt } from "@/lib/ai/prompts/vocabularySuggestions";
import { VocabularyLookupResponseSchema } from "@/lib/ai/schemas";
import { checkRateLimit } from "@/lib/auth/rateLimit";
import { handleApiError, requireUser, unauthorizedResponse } from "@/lib/api/helpers";

const LookupSchema = z.object({
  query: z.string().trim().min(1, "Please enter a word or phrase").max(80),
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return unauthorizedResponse();

    const rl = checkRateLimit(`vocab-lookup:${user.id}`, 30, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many vocabulary lookup requests. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { query } = LookupSchema.parse(body);

    const provider = getAIProvider();
    const { systemInstruction, userPrompt } = buildVocabularyLookupPrompt({
      query,
      proficiencyLevel: user.proficiencyLevel,
    });

    const result = await provider.generateStructured({
      systemInstruction,
      userPrompt,
      schema: VocabularyLookupResponseSchema,
      temperature: 0.3,
    });

    return NextResponse.json({ result });
  } catch (err) {
    return handleApiError(err);
  }
}
