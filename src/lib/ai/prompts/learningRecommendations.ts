import type { DifficultyLevel } from "../schemas";

export interface RecommendationsPromptInput {
  proficiencyLevel: DifficultyLevel;
  learningGoals: string[];
  totalSpeakingSessions: number;
  totalGrammarChecks: number;
  savedVocabularyCount: number;
  averageQuizScore: number | null;
  recentTopics: string[];
}

export function buildLearningRecommendationsPrompt(input: RecommendationsPromptInput) {
  const systemInstruction = `You are a personalized English learning curriculum advisor.
Role & Constraints:
- Recommend concrete next exercises grounded ONLY in the learner's real stored activity metrics.
- Tailor difficulty to "${input.proficiencyLevel}" and their stated goals.
- Output ONLY valid JSON matching the schema.`;

  const userPrompt = `Learner Activity Summary:
- Proficiency Level: ${input.proficiencyLevel}
- Learning Goals: ${input.learningGoals.length > 0 ? input.learningGoals.join(", ") : "General English fluency"}
- Total Voice Practice Sessions: ${input.totalSpeakingSessions}
- Total Grammar Checks: ${input.totalGrammarChecks}
- Saved Vocabulary Words: ${input.savedVocabularyCount}
- Average Quiz Score: ${input.averageQuizScore !== null ? `${input.averageQuizScore}%` : "No quizzes completed yet"}
- Recent Topics Practiced: ${input.recentTopics.length > 0 ? input.recentTopics.join(", ") : "None yet"}

Return strict JSON with keys:
- focusSummary (string, 1-2 sentences diagnosing their next best focus)
- recommendations (array of 3 objects: { title, module: "voice-practice"|"grammar-checker"|"vocabulary"|"conversation"|"games"|"speech-generator", reason, actionLabel, estimatedMinutes })`;

  return { systemInstruction, userPrompt };
}
