import { describe, it, expect } from "vitest";
import { parseAndValidateJson, mapGeminiError, zodToGeminiSchema } from "@/lib/ai/gemini";
import {
  GrammarCheckResponseSchema,
  SpeakingFeedbackResponseSchema,
} from "@/lib/ai/schemas";
import { AIError, getAIProvider } from "@/lib/ai/provider";
import { buildGrammarCorrectionPrompt } from "@/lib/ai/prompts/grammarCorrection";
import { buildSpeakingFeedbackPrompt } from "@/lib/ai/prompts/speakingFeedback";
import { buildSpeechGenerationPrompt } from "@/lib/ai/prompts/speechGeneration";
import { buildConversationPrompt } from "@/lib/ai/prompts/conversationAssistant";
import { buildLearningRecommendationsPrompt } from "@/lib/ai/prompts/learningRecommendations";
import { getPronunciationCapability } from "@/lib/speech/pronunciation";

describe("AI Schema Validation & Error Handling", () => {
  it("parses valid structured JSON wrapped in markdown code fences", () => {
    const raw = `\`\`\`json
    {
      "originalText": "I goes home.",
      "correctedText": "I went home.",
      "improvedSentence": "I headed home after class.",
      "errors": [
        {
          "incorrectSegment": "goes",
          "correctedSegment": "went",
          "category": "grammar",
          "explanation": "Use past tense 'went' or present 'go' with 'I'."
        }
      ],
      "naturalAlternatives": ["I returned home."],
      "learningSuggestions": ["Review subject-verb agreement with 'I'."]
    }
    \`\`\``;

    const parsed = parseAndValidateJson(raw, GrammarCheckResponseSchema);
    expect(parsed.correctedText).toBe("I went home.");
    expect(parsed.errors).toHaveLength(1);
  });

  it("throws AI_INVALID_RESPONSE for malformed JSON or missing required fields", () => {
    expect(() => parseAndValidateJson("{not valid json", GrammarCheckResponseSchema)).toThrow(
      AIError
    );

    try {
      parseAndValidateJson(JSON.stringify({ overallScore: 150 }), SpeakingFeedbackResponseSchema);
      expect.unreachable("Expected schema validation failure");
    } catch (err) {
      expect(err).toBeInstanceOf(AIError);
      expect((err as AIError).code).toBe("AI_INVALID_RESPONSE");
    }
  });

  it("honestly fails with AI_NOT_CONFIGURED when GEMINI_API_KEY is unset", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const provider = getAIProvider();
      expect(provider.isConfigured()).toBe(false);
      await expect(
        provider.generateStructured({
          systemInstruction: "test",
          userPrompt: "test",
          schema: GrammarCheckResponseSchema,
        })
      ).rejects.toMatchObject({ code: "AI_NOT_CONFIGURED" });
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it("does not report acoustic pronunciation available when Azure Speech keys are absent", () => {
    const prevKey = process.env.AZURE_SPEECH_KEY;
    delete process.env.AZURE_SPEECH_KEY;
    try {
      const cap = getPronunciationCapability();
      expect(cap.configured).toBe(false);
      expect(cap.limitationNotice.toLowerCase()).toContain("transcript-based speaking feedback");
    } finally {
      if (prevKey !== undefined) process.env.AZURE_SPEECH_KEY = prevKey;
    }
  });

  it("classifies Gemini API invalid keys, quota exhaustion, model errors, and network errors without leaking keys", () => {
    const badKey = mapGeminiError(
      new Error("401 API_KEY_INVALID for AIzaSyDummySecretKeyValue1234567890"),
      "generation"
    );
    expect(badKey.code).toBe("AI_INVALID_KEY");
    expect(badKey.message).not.toContain("AIzaSy");

    const quotaErr = mapGeminiError(new Error("429 RESOURCE_EXHAUSTED quota exceeded"), "generation");
    expect(quotaErr.code).toBe("AI_RATE_LIMITED");
    expect(quotaErr.statusCode).toBe(429);

    const modelErr = mapGeminiError(new Error("404 model gemini-unknown not found"), "generation");
    expect(modelErr.code).toBe("AI_UNAVAILABLE");
    expect(modelErr.statusCode).toBe(502);

    const netErr = mapGeminiError(new Error("fetch failed: ECONNREFUSED"), "transcription");
    expect(netErr.code).toBe("AI_UNAVAILABLE");
    expect(netErr.statusCode).toBe(503);
  });

  it("converts Zod response schemas to Gemini responseSchema objects", () => {
    const geminiSchema = zodToGeminiSchema(SpeakingFeedbackResponseSchema);
    expect(geminiSchema.type).toBe("OBJECT");
    expect(geminiSchema.properties?.suggestedExercises?.type).toBe("ARRAY");
    expect(geminiSchema.properties?.suggestedExercises?.items?.type).toBe("STRING");
    expect(geminiSchema.properties?.overallScore?.type).toBe("INTEGER");
  });
});

describe("Prompt Engineering Templates", () => {
  it("customizes grammar, speech, conversation, and speaking prompts by difficulty", () => {
    const grammarPrompt = buildGrammarCorrectionPrompt({
      text: "She don't know.",
      proficiencyLevel: "beginner",
    });
    expect(grammarPrompt.systemInstruction).toContain("beginner");
    expect(grammarPrompt.systemInstruction).toContain("NEVER change the original meaning");

    const speechPrompt = buildSpeechGenerationPrompt({
      topic: "Clean Energy",
      difficulty: "advanced",
      durationMinutes: 2.5,
      tone: "Persuasive",
    });
    expect(speechPrompt.systemInstruction).toContain("advanced");
    expect(speechPrompt.userPrompt).toContain("Clean Energy");

    const convPrompt = buildConversationPrompt({
      scenario: "Job Interview",
      difficulty: "intermediate",
      userMessage: "I am excited for this position.",
      history: [],
    });
    expect(convPrompt.systemInstruction).toContain("Job Interview");
    expect(convPrompt.systemInstruction).toContain("DO NOT interrupt");

    const speakingPrompt = buildSpeakingFeedbackPrompt({
      topicTitle: "Active Listening",
      category: "Communication Skills",
      difficulty: "intermediate",
      transcript: "Active listening helps team members understand each other better.",
      durationSeconds: 30,
    });
    expect(speakingPrompt.systemInstruction).toContain("NEVER invent, mention, or score acoustic pronunciation");

    const recPrompt = buildLearningRecommendationsPrompt({
      proficiencyLevel: "intermediate",
      learningGoals: ["Prepare for job interviews"],
      totalSpeakingSessions: 4,
      totalGrammarChecks: 2,
      savedVocabularyCount: 8,
      averageQuizScore: 85,
      recentTopics: ["Talking About Your Strengths in a Job Interview"],
    });
    expect(recPrompt.systemInstruction).toContain("intermediate");
    expect(recPrompt.userPrompt).toContain("Prepare for job interviews");
  });
});
