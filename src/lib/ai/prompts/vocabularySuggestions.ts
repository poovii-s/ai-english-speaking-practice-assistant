import type { DifficultyLevel } from "../schemas";

export interface VocabularyPromptInput {
  query: string;
  proficiencyLevel: DifficultyLevel;
}

export function buildVocabularyLookupPrompt(input: VocabularyPromptInput) {
  const systemInstruction = `You are an English lexicographer and ESL educator.
Role & Constraints:
- Explain English words clearly for a ${input.proficiencyLevel} learner.
- Provide accurate definitions, a plain-English simple explanation, a realistic everyday example sentence, useful synonyms, and a practical usage tip.
- Include up to 3 closely related vocabulary words at a helpful level.
- Output ONLY valid JSON matching the schema.`;

  const userPrompt = `Look up and explain the English word or phrase: "${input.query.trim()}"
Target learner proficiency: ${input.proficiencyLevel}

Return strict JSON with keys:
- entry: { word, partOfSpeech, meaning, simpleExplanation, exampleSentence, synonyms (array of 2-5 strings), difficulty ("beginner"|"intermediate"|"advanced"), usageTip }
- relatedWords: array of 1-3 objects with the exact same fields as entry.`;

  return { systemInstruction, userPrompt };
}
