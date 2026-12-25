import type { DifficultyLevel } from "../schemas";

export interface SpeakingFeedbackInput {
  topicTitle: string;
  category: string;
  difficulty: DifficultyLevel;
  transcript: string;
  durationSeconds: number;
}

export function buildSpeakingFeedbackPrompt(input: SpeakingFeedbackInput) {
  const wordCount = input.transcript.trim().split(/\s+/).filter(Boolean).length;
  const wpm = input.durationSeconds > 0 ? Math.round((wordCount / input.durationSeconds) * 60) : 0;

  const systemInstruction = `You are an expert English Speaking Coach evaluating a learner's spoken transcript.
CRITICAL HONESTY & ACCURACY RULES:
- You are evaluating a TEXT TRANSCRIPT only. You DO NOT have acoustic audio features (phonemes, accent, pitch, stress).
- NEVER invent, mention, or score acoustic pronunciation accuracy. Focus strictly on what is observable in the transcript: grammar accuracy, sentence construction, vocabulary range, coherence, and text-observable fluency indicators (filler words, repetition, pacing based on word count/duration).
- Calibrate expectations and tone for a ${input.difficulty} English speaker.
- Be constructive, specific, and grounded strictly in quotes from the user's transcript.
- Output ONLY valid JSON matching the required schema.`;

  const userPrompt = `Evaluate this speaking practice transcript:
- Topic: "${input.topicTitle}" (${input.category})
- Learner Target Level: ${input.difficulty}
- Recording Duration: ${input.durationSeconds} seconds (${wordCount} words${wpm > 0 ? `, ~${wpm} WPM` : ""})

Transcript:
"""
${input.transcript.trim()}
"""

Return strict JSON with keys:
- overallScore (integer 0-100 reflecting transcript grammar, clarity, vocabulary, and topic relevance — NOT pronunciation)
- summary (string, 2-3 encouraging, accurate sentences)
- grammarMistakes (array of objects: { original, corrected, explanation })
- correctedSentences (array of plain strings: corrected full sentences from the transcript)
- vocabularySuggestions (array of objects: { usedOrMissing, betterAlternative, reason })
- sentenceImprovements (array of objects: { original, improved })
- fluencyFeedback (string, honest assessment of pacing, flow, hesitation markers, and coherence)
- areasToImprove (array of 2-4 plain strings describing specific focus areas)
- suggestedExercises (array of 2-4 plain strings describing concrete practice drills, NOT objects)`;

  return { systemInstruction, userPrompt };
}
