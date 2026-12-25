import { z } from "zod";
import { createGeminiProvider } from "./gemini";

export type AIErrorCode =
  | "AI_NOT_CONFIGURED"
  | "AI_INVALID_KEY"
  | "AI_UNAVAILABLE"
  | "AI_INVALID_RESPONSE"
  | "AI_RATE_LIMITED";

export class AIError extends Error {
  public readonly code: AIErrorCode;
  public readonly statusCode: number;

  constructor(code: AIErrorCode, message: string, statusCode = 503) {
    super(message);
    this.name = "AIError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface StructuredPromptRequest<T extends z.ZodTypeAny> {
  systemInstruction: string;
  userPrompt: string;
  schema: T;
  temperature?: number;
}

export interface AudioTranscriptionRequest {
  audioBase64: string;
  mimeType: string;
}

export interface AIProvider {
  readonly name: string;
  isConfigured(): boolean;
  generateStructured<T extends z.ZodTypeAny>(req: StructuredPromptRequest<T>): Promise<z.infer<T>>;
  transcribeAudio(req: AudioTranscriptionRequest): Promise<string>;
}

/**
 * Factory returning the active AI provider based on environment configuration.
 * Currently defaults to Google Gemini; additional providers can be added without modifying feature modules.
 */
export function getAIProvider(): AIProvider {
  const providerName = (process.env.AI_PROVIDER || "gemini").toLowerCase();
  if (providerName === "gemini") {
    return createGeminiProvider();
  }
  throw new AIError(
    "AI_NOT_CONFIGURED",
    `Unsupported AI_PROVIDER "${providerName}". Supported provider: gemini.`,
    503
  );
}

export function isAIConfigured(): boolean {
  try {
    return getAIProvider().isConfigured();
  } catch {
    return false;
  }
}
