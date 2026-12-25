import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { z } from "zod";
import {
  AIError,
  type AIProvider,
  type AudioTranscriptionRequest,
  type StructuredPromptRequest,
} from "./provider";

export function zodToGeminiSchema(schema: z.ZodTypeAny): Schema {
  if (schema instanceof z.ZodNullable) {
    return { ...zodToGeminiSchema(schema._def.innerType), nullable: true };
  }
  if (schema instanceof z.ZodOptional || schema instanceof z.ZodDefault) {
    return zodToGeminiSchema(schema._def.innerType);
  }
  if (schema instanceof z.ZodString) {
    return { type: Type.STRING };
  }
  if (schema instanceof z.ZodNumber) {
    const isInt = schema._def.checks?.some((c: { kind: string }) => c.kind === "int");
    return { type: isInt ? Type.INTEGER : Type.NUMBER };
  }
  if (schema instanceof z.ZodBoolean) {
    return { type: Type.BOOLEAN };
  }
  if (schema instanceof z.ZodEnum) {
    return { type: Type.STRING, enum: [...schema._def.values] };
  }
  if (schema instanceof z.ZodArray) {
    const minItems = schema._def.minLength?.value;
    const maxItems = schema._def.maxLength?.value;
    return {
      type: Type.ARRAY,
      items: zodToGeminiSchema(schema._def.type),
      ...(typeof minItems === "number" ? { minItems: String(minItems) } : {}),
      ...(typeof maxItems === "number" ? { maxItems: String(maxItems) } : {}),
    };
  }
  if (schema instanceof z.ZodObject) {
    const shape = schema.shape as Record<string, z.ZodTypeAny>;
    const properties: Record<string, Schema> = {};
    const required: string[] = [];
    for (const [key, fieldSchema] of Object.entries(shape)) {
      properties[key] = zodToGeminiSchema(fieldSchema);
      if (!(fieldSchema instanceof z.ZodOptional)) {
        required.push(key);
      }
    }
    return {
      type: Type.OBJECT,
      properties,
      required,
    };
  }
  return { type: Type.STRING };
}

export function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith("```")) {
    const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  return trimmed;
}

export function parseAndValidateJson<T extends z.ZodTypeAny>(
  rawText: string,
  schema: T
): z.infer<T> {
  const jsonText = extractJsonText(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new AIError(
      "AI_INVALID_RESPONSE",
      "The AI model returned malformed JSON that failed syntax parsing.",
      502
    );
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new AIError(
      "AI_INVALID_RESPONSE",
      `The AI response failed schema validation (${issues}).`,
      502
    );
  }
  return result.data;
}

function sanitizeErrorMessage(message: string): string {
  // Never echo potential API keys (e.g., AIza...) in error messages
  return message.replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_KEY]");
}

export function mapGeminiError(
  err: unknown,
  context: "generation" | "transcription"
): AIError {
  if (err instanceof AIError) return err;

  const rawMessage = err instanceof Error ? err.message : "Unknown Gemini API error";
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("unauthenticated") ||
    lower.includes("permission_denied")
  ) {
    return new AIError(
      "AI_INVALID_KEY",
      "The configured Gemini API key was rejected by Google Gemini. Verify GEMINI_API_KEY in .env.local.",
      502
    );
  }

  if (
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit")
  ) {
    return new AIError(
      "AI_RATE_LIMITED",
      "AI service quota or rate limit reached. Please wait a moment and try again.",
      429
    );
  }

  if (lower.includes("404") || (lower.includes("model") && lower.includes("not found"))) {
    return new AIError(
      "AI_UNAVAILABLE",
      "The configured Gemini model could not be found. Verify GEMINI_MODEL in .env.local (for example, gemini-3.5-flash-lite).",
      502
    );
  }

  if (
    lower.includes("fetch failed") ||
    lower.includes("econnrefused") ||
    lower.includes("etimedout") ||
    lower.includes("enotfound") ||
    lower.includes("network")
  ) {
    return new AIError(
      "AI_UNAVAILABLE",
      "Network error while contacting the Gemini AI service. Check your internet connection and try again.",
      503
    );
  }

  const safeMsg = sanitizeErrorMessage(rawMessage);
  return new AIError(
    "AI_UNAVAILABLE",
    context === "transcription"
      ? `Audio transcription service failed: ${safeMsg}`
      : `Unable to reach Gemini AI service: ${safeMsg}`,
    503
  );
}

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_GEMINI_MODEL = "gemini-3.5-flash-lite";

function isModelUnavailableError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("404") ||
    msg.includes("not_found") ||
    msg.includes("no longer available") ||
    (msg.includes("model") && msg.includes("not found"))
  );
}

async function runWithModelFallback<R>(
  primaryModel: string,
  fn: (modelName: string) => Promise<R>
): Promise<R> {
  try {
    return await fn(primaryModel);
  } catch (err) {
    if (primaryModel !== FALLBACK_GEMINI_MODEL && isModelUnavailableError(err)) {
      return await fn(FALLBACK_GEMINI_MODEL);
    }
    throw err;
  }
}

export function createGeminiProvider(): AIProvider {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  const ensureClient = (): GoogleGenAI => {
    if (!apiKey) {
      throw new AIError(
        "AI_NOT_CONFIGURED",
        "Gemini API key is not configured. Set GEMINI_API_KEY in .env.local to enable live AI features.",
        503
      );
    }
    return new GoogleGenAI({ apiKey });
  };

  return {
    name: "gemini",
    isConfigured(): boolean {
      return apiKey.length > 0;
    },

    async generateStructured<T extends z.ZodTypeAny>(
      req: StructuredPromptRequest<T>
    ): Promise<z.infer<T>> {
      const ai = ensureClient();

      try {
        const response = await runWithModelFallback(model, (activeModel) =>
          ai.models.generateContent({
            model: activeModel,
            contents: req.userPrompt,
            config: {
              systemInstruction: req.systemInstruction,
              responseMimeType: "application/json",
              responseSchema: zodToGeminiSchema(req.schema),
              temperature: req.temperature ?? 0.4,
            },
          })
        );

        const text = response.text;
        if (!text || !text.trim()) {
          throw new AIError(
            "AI_INVALID_RESPONSE",
            "The AI model returned an empty response.",
            502
          );
        }

        return parseAndValidateJson(text, req.schema);
      } catch (err) {
        throw mapGeminiError(err, "generation");
      }
    },

    async transcribeAudio(req: AudioTranscriptionRequest): Promise<string> {
      const ai = ensureClient();
      try {
        const response = await runWithModelFallback(model, (activeModel) =>
          ai.models.generateContent({
            model: activeModel,
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: "Transcribe the spoken English audio verbatim into plain text. Return only the accurate spoken words without commentary or timestamps. If the audio is silent or unintelligible, return an empty string.",
                  },
                  {
                    inlineData: {
                      mimeType: req.mimeType,
                      data: req.audioBase64,
                    },
                  },
                ],
              },
            ],
            config: {
              temperature: 0.1,
            },
          })
        );

        return (response.text ?? "").trim();
      } catch (err) {
        throw mapGeminiError(err, "transcription");
      }
    },
  };
}
