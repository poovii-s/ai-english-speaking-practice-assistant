import type { DifficultyLevel } from "../schemas";

export interface SpeechPromptInput {
  topic: string;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  tone: string;
}

const COMPLEXITY_GUIDE: Record<DifficultyLevel, string> = {
  beginner:
    "Use everyday high-frequency vocabulary, short to medium sentences (8-14 words), and clear transition words (First, Next, Finally).",
  intermediate:
    "Use natural conversational idioms, varied sentence structures, and moderately rich descriptive vocabulary suitable for college students and job seekers.",
  advanced:
    "Use sophisticated rhetoric, precise academic or executive vocabulary, nuanced transitions, and persuasive cadence while remaining completely natural when spoken aloud.",
};

export function buildSpeechGenerationPrompt(input: SpeechPromptInput) {
  const targetWordCount = Math.round(input.durationMinutes * 135);

  const systemInstruction = `You are an expert public speaking coach and English speechwriter.
Role & Constraints:
- Write speeches meant to be SPOKEN ALOUD—natural rhythm, breathable pauses, conversational warmth, zero robotic or repetitive filler.
- Calibrate vocabulary and sentence length strictly for a ${input.difficulty} English speaker: ${COMPLEXITY_GUIDE[input.difficulty]}
- Aim for roughly ${targetWordCount} total words across introduction + mainContent + conclusion (suitable for ~${input.durationMinutes} minutes at ~130-140 words per minute).
- Match the requested tone (${input.tone}) authentically.
- Output ONLY valid JSON matching the requested schema.`;

  const userPrompt = `Generate an English practice speech with these parameters:
- Topic: "${input.topic.trim()}"
- Proficiency Level: ${input.difficulty}
- Target Duration: ${input.durationMinutes} minutes (~${targetWordCount} words total)
- Preferred Tone: ${input.tone}

Return strict JSON with keys:
- title (string)
- introduction (string, engaging hook + thesis)
- mainContent (string, 2-3 well-structured spoken paragraphs)
- conclusion (string, memorable closing)
- estimatedReadingMinutes (number, e.g., ${input.durationMinutes})
- importantVocabulary (array of 4-7 objects: { word, meaning })
- usefulPhrases (array of 4-6 natural spoken phrases extracted from or ideal for this speech)`;

  return { systemInstruction, userPrompt };
}
