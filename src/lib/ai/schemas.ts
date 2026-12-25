import { z } from "zod";

export const DifficultySchema = z.enum(["beginner", "intermediate", "advanced"]);
export type DifficultyLevel = z.infer<typeof DifficultySchema>;

// 1. Grammar Correction Schema
export const GrammarErrorItemSchema = z.object({
  incorrectSegment: z.string().min(1),
  correctedSegment: z.string().min(1),
  category: z.enum(["grammar", "spelling", "punctuation", "sentence_structure", "word_choice"]),
  explanation: z.string().min(1),
});

export const GrammarCheckResponseSchema = z.object({
  originalText: z.string().min(1),
  correctedText: z.string().min(1),
  improvedSentence: z.string().min(1),
  errors: z.array(GrammarErrorItemSchema),
  naturalAlternatives: z.array(z.string().min(1)).max(5),
  learningSuggestions: z.array(z.string().min(1)).min(1).max(6),
});
export type GrammarCheckResponse = z.infer<typeof GrammarCheckResponseSchema>;

// 2. Speech Generation Schema
export const SpeechVocabularyItemSchema = z.object({
  word: z.string().min(1),
  meaning: z.string().min(1),
});

export const SpeechGenerationResponseSchema = z.object({
  title: z.string().min(1),
  introduction: z.string().min(20),
  mainContent: z.string().min(60),
  conclusion: z.string().min(20),
  estimatedReadingMinutes: z.number().min(1).max(10),
  importantVocabulary: z.array(SpeechVocabularyItemSchema).min(3).max(10),
  usefulPhrases: z.array(z.string().min(1)).min(3).max(10),
});
export type SpeechGenerationResponse = z.infer<typeof SpeechGenerationResponseSchema>;

// 3. Vocabulary Suggestions / Lookup Schema
export const VocabularyEntrySchema = z.object({
  word: z.string().min(1),
  partOfSpeech: z.string().min(1),
  meaning: z.string().min(1),
  simpleExplanation: z.string().min(1),
  exampleSentence: z.string().min(1),
  synonyms: z.array(z.string().min(1)).min(1).max(6),
  difficulty: DifficultySchema,
  usageTip: z.string().min(1),
});

export const VocabularyLookupResponseSchema = z.object({
  entry: VocabularyEntrySchema,
  relatedWords: z.array(VocabularyEntrySchema).max(4),
});
export type VocabularyLookupResponse = z.infer<typeof VocabularyLookupResponseSchema>;

// 4. Conversation Assistant Schema
export const ConversationResponseSchema = z.object({
  reply: z.string().min(1),
  followUpQuestion: z.string().min(1),
  gentleCorrection: z
    .object({
      originalPhrase: z.string().min(1),
      suggestedPhrase: z.string().min(1),
      reason: z.string().min(1),
    })
    .nullable(),
  betterExpressions: z.array(z.string().min(1)).max(3),
});
export type ConversationResponse = z.infer<typeof ConversationResponseSchema>;

// 5. Speaking Feedback Schema (Transcript-based, NO fabricated acoustic pronunciation scores)
export const SpeakingGrammarMistakeSchema = z.object({
  original: z.string().min(1),
  corrected: z.string().min(1),
  explanation: z.string().min(1),
});

export const SpeakingFeedbackResponseSchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  summary: z.string().min(1),
  grammarMistakes: z.array(SpeakingGrammarMistakeSchema),
  correctedSentences: z.array(z.string().min(1)),
  vocabularySuggestions: z
    .array(
      z.object({
        usedOrMissing: z.string().min(1),
        betterAlternative: z.string().min(1),
        reason: z.string().min(1),
      })
    )
    .max(8),
  sentenceImprovements: z.array(
    z.object({
      original: z.string().min(1),
      improved: z.string().min(1),
    })
  ),
  fluencyFeedback: z.string().min(1),
  areasToImprove: z.array(z.string().min(1)).min(1).max(6),
  suggestedExercises: z.array(z.string().min(1)).min(1).max(5),
});
export type SpeakingFeedbackResponse = z.infer<typeof SpeakingFeedbackResponseSchema>;

// 6. Learning Recommendations Schema
export const LearningRecommendationsResponseSchema = z.object({
  focusSummary: z.string().min(1),
  recommendations: z
    .array(
      z.object({
        title: z.string().min(1),
        module: z.enum(["voice-practice", "grammar-checker", "vocabulary", "conversation", "games", "speech-generator"]),
        reason: z.string().min(1),
        actionLabel: z.string().min(1),
        estimatedMinutes: z.number().int().min(3).max(45),
      })
    )
    .min(2)
    .max(4),
});
export type LearningRecommendationsResponse = z.infer<typeof LearningRecommendationsResponseSchema>;
