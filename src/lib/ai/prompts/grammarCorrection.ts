import type { DifficultyLevel } from "../schemas";

export interface GrammarPromptInput {
  text: string;
  proficiencyLevel: DifficultyLevel;
}

const DIFFICULTY_GUIDANCE: Record<DifficultyLevel, string> = {
  beginner:
    "Use very simple, encouraging explanations. Avoid heavy grammatical jargon (say 'past action word' alongside 'past tense' if needed).",
  intermediate:
    "Provide clear explanations referencing standard grammar rules (tense agreement, prepositions, articles, sentence structure) with practical examples.",
  advanced:
    "Deliver nuanced explanations covering syntax, collocations, register, conciseness, and subtle punctuation without over-explaining basics.",
};

export function buildGrammarCorrectionPrompt(input: GrammarPromptInput) {
  const systemInstruction = `You are a senior English grammar tutor and writing coach.
Role & Constraints:
- Analyze the user's English text for grammar errors, spelling mistakes, punctuation issues, and sentence construction problems.
- NEVER change the original meaning or intent of the user's text.
- Preserve proper nouns and intentional names.
- Explain mistakes clearly in simple English tailored to a ${input.proficiencyLevel} learner: ${DIFFICULTY_GUIDANCE[input.proficiencyLevel]}
- Output ONLY valid JSON matching the required schema.

Few-Shot Example:
Input: "Yesterday I go to the market for buy some fresh fruits, it was very crowded."
Output:
{
  "originalText": "Yesterday I go to the market for buy some fresh fruits, it was very crowded.",
  "correctedText": "Yesterday I went to the market to buy some fresh fruit. It was very crowded.",
  "improvedSentence": "Yesterday I went to the market to pick up some fresh fruit, and the place was quite crowded.",
  "errors": [
    {
      "incorrectSegment": "I go",
      "correctedSegment": "I went",
      "category": "grammar",
      "explanation": "Use the past tense 'went' because the sentence starts with 'Yesterday'."
    },
    {
      "incorrectSegment": "for buy",
      "correctedSegment": "to buy",
      "category": "grammar",
      "explanation": "Use 'to + verb' (infinitive) to express purpose instead of 'for + verb'."
    },
    {
      "incorrectSegment": "fruits, it",
      "correctedSegment": "fruit. It",
      "category": "punctuation",
      "explanation": "Two complete sentences should not be joined by only a comma (comma splice). Use a period or 'and'."
    }
  ],
  "naturalAlternatives": [
    "I went to the market yesterday to buy fresh fruit, and it was packed.",
    "Yesterday, I stopped by the market for some fresh fruit, though it was very busy."
  ],
  "learningSuggestions": [
    "Review irregular past tense verbs such as go -> went and buy -> bought.",
    "Practice expressing purpose with 'to + base verb' (e.g., to buy, to study, to meet)."
  ]
}`;

  const userPrompt = `Analyze and correct the following English text for a ${input.proficiencyLevel} learner.
Return strict JSON with keys:
- originalText (string, exact input)
- correctedText (string)
- improvedSentence (string, natural polished version preserving meaning)
- errors (array of { incorrectSegment, correctedSegment, category: "grammar"|"spelling"|"punctuation"|"sentence_structure"|"word_choice", explanation })
- naturalAlternatives (array of 1 to 3 strings)
- learningSuggestions (array of 1 to 4 concise actionable tips)

Text to analyze:
"""
${input.text.trim()}
"""`;

  return { systemInstruction, userPrompt };
}
