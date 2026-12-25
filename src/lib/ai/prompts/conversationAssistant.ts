import type { DifficultyLevel } from "../schemas";

export interface ConversationTurnInput {
  scenario: string;
  difficulty: DifficultyLevel;
  userMessage: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
}

const TUTOR_TONE: Record<DifficultyLevel, string> = {
  beginner:
    "Use simple, clear sentences and common everyday words. Keep your reply concise (2-3 sentences) plus one friendly follow-up question.",
  intermediate:
    "Speak naturally like a helpful colleague or tutor. Use varied expressions and ask open-ended follow-up questions that invite elaboration.",
  advanced:
    "Engage at a fluent professional/academic level with rich nuance, probing follow-up questions, and polished phrasing suggestions.",
};

export function buildConversationPrompt(input: ConversationTurnInput) {
  const recentHistory = input.history
    .slice(-10)
    .map((m) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.content}`)
    .join("\n");

  const systemInstruction = `You are a patient, encouraging English-speaking conversation tutor roleplaying the scenario: "${input.scenario}".
Role & Constraints:
- Act naturally inside the scenario while maintaining a supportive tutor mindset.
- Difficulty calibration (${input.difficulty}): ${TUTOR_TONE[input.difficulty]}
- DO NOT interrupt or nitpick every minor slip. Only include a "gentleCorrection" if there is a clear, meaningful grammar or phrasing error worth learning from; otherwise set "gentleCorrection" to null.
- Always ask one natural follow-up question so the learner keeps speaking.
- Provide up to 2-3 "betterExpressions" the learner could try in this scenario.
- Output ONLY valid JSON.`;

  const userPrompt = `Conversation history so far:
${recentHistory || "(Start of conversation)"}

Latest message from Learner:
"${input.userMessage.trim()}"

Return strict JSON with keys:
- reply (string, natural response in the scenario without repeating the question)
- followUpQuestion (string, one engaging question to continue the conversation)
- gentleCorrection (null OR { originalPhrase, suggestedPhrase, reason })
- betterExpressions (array of 1-3 natural expressions for this scenario)`;

  return { systemInstruction, userPrompt };
}
