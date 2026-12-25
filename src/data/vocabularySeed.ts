import type { DifficultyLevel } from "@/lib/ai/schemas";

export interface DailyVocabularyItem {
  word: string;
  partOfSpeech: string;
  meaning: string;
  simpleExplanation: string;
  exampleSentence: string;
  synonyms: string[];
  difficulty: DifficultyLevel;
}

export const DAILY_VOCABULARY_SEED: DailyVocabularyItem[] = [
  {
    word: "articulate",
    partOfSpeech: "adjective / verb",
    meaning: "Able to express ideas clearly and effectively in speech or writing.",
    simpleExplanation: "Speaking in a clear, well-organized way so listeners easily understand your point.",
    exampleSentence: "During the presentation, Priya was remarkably articulate when explaining the project timeline.",
    synonyms: ["eloquent", "clear", "expressive", "coherent"],
    difficulty: "intermediate",
  },
  {
    word: "concise",
    partOfSpeech: "adjective",
    meaning: "Giving a lot of information clearly and in a few words.",
    simpleExplanation: "Short and direct without wasting extra words.",
    exampleSentence: "A concise email update saves your manager time while still covering every important detail.",
    synonyms: ["brief", "succinct", "compact", "to the point"],
    difficulty: "intermediate",
  },
  {
    word: "confident",
    partOfSpeech: "adjective",
    meaning: "Feeling sure about your own abilities, qualities, or ideas.",
    simpleExplanation: "Believing in yourself when you speak or try something new.",
    exampleSentence: "After practicing her introduction five times, she felt confident walking into the interview room.",
    synonyms: ["assured", "self-assured", "poised", "certain"],
    difficulty: "beginner",
  },
  {
    word: "clarify",
    partOfSpeech: "verb",
    meaning: "To make a statement or situation less confused and more clearly understood.",
    simpleExplanation: "To explain something again or ask a question so there is no confusion.",
    exampleSentence: "Could you clarify what deadline we should aim for on the final report?",
    synonyms: ["explain", "illuminate", "simplify", "spell out"],
    difficulty: "beginner",
  },
  {
    word: "resilient",
    partOfSpeech: "adjective",
    meaning: "Able to withstand or recover quickly from difficult conditions.",
    simpleExplanation: "Staying strong and bouncing back after a mistake or setback.",
    exampleSentence: "Resilient learners treat grammar mistakes as helpful clues rather than reasons to quit.",
    synonyms: ["adaptable", "tough", "determined", "hardy"],
    difficulty: "intermediate",
  },
  {
    word: "collaborate",
    partOfSpeech: "verb",
    meaning: "To work jointly with others on an activity or project.",
    simpleExplanation: "Working together as a team toward a shared goal.",
    exampleSentence: "Engineering and design teams collaborate closely before launching any new feature.",
    synonyms: ["cooperate", "partner", "team up", "work together"],
    difficulty: "beginner",
  },
  {
    word: "pragmatic",
    partOfSpeech: "adjective",
    meaning: "Dealing with things sensibly and realistically in a practical way.",
    simpleExplanation: "Focusing on what actually works in real life rather than only theory.",
    exampleSentence: "Taking a pragmatic approach, the team fixed the login bug before adding new animations.",
    synonyms: ["practical", "realistic", "sensible", "matter-of-fact"],
    difficulty: "advanced",
  },
  {
    word: "nuance",
    partOfSpeech: "noun",
    meaning: "A subtle difference in or shade of meaning, expression, or tone.",
    simpleExplanation: "A small detail in word choice or tone that slightly changes what a sentence feels like.",
    exampleSentence: "Understanding the nuance between 'confident' and 'arrogant' helps you choose better words in interviews.",
    synonyms: ["subtlety", "distinction", "shade", "refinement"],
    difficulty: "advanced",
  },
  {
    word: "persuasive",
    partOfSpeech: "adjective",
    meaning: "Good at convincing someone to do or believe something through reasoning.",
    simpleExplanation: "Able to help listeners agree with your idea using good reasons and examples.",
    exampleSentence: "He gave a persuasive three-minute speech supported by real student survey data.",
    synonyms: ["convincing", "compelling", "influential", "credible"],
    difficulty: "intermediate",
  },
  {
    word: "hesitate",
    partOfSpeech: "verb",
    meaning: "To pause in indecision before saying or doing something.",
    simpleExplanation: "Stopping for a moment because you feel unsure or nervous.",
    exampleSentence: "Do not hesitate to ask questions whenever a speaker uses an unfamiliar term.",
    synonyms: ["pause", "waver", "delay", "hang back"],
    difficulty: "beginner",
  },
  {
    word: "ubiquitous",
    partOfSpeech: "adjective",
    meaning: "Present, appearing, or found everywhere.",
    simpleExplanation: "Something so common that you see it almost everywhere you go.",
    exampleSentence: "Video conferencing tools have become ubiquitous in modern university and corporate life.",
    synonyms: ["omnipresent", "pervasive", "everywhere", "universal"],
    difficulty: "advanced",
  },
  {
    word: "summarize",
    partOfSpeech: "verb",
    meaning: "To give a brief statement of the main points of something.",
    simpleExplanation: "Sharing just the key ideas in a few short sentences.",
    exampleSentence: "At the end of the meeting, Maya helped summarize our next three action items.",
    synonyms: ["recap", "condense", "outline", "sum up"],
    difficulty: "beginner",
  },
];
