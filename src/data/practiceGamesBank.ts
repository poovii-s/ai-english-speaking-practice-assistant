import type { DifficultyLevel } from "@/lib/ai/schemas";

export type GameType =
  | "vocabulary_quiz"
  | "grammar_quiz"
  | "fill_in_blanks"
  | "sentence_correction"
  | "word_meaning_challenge";

export interface GameMetadata {
  id: GameType;
  title: string;
  description: string;
  instructions: string;
}

export interface GameQuestion {
  id: string;
  gameType: GameType;
  difficulty: DifficultyLevel;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const PRACTICE_GAMES_META: GameMetadata[] = [
  {
    id: "vocabulary_quiz",
    title: "Vocabulary Quiz",
    description: "Choose the most accurate word to fit real-world academic and workplace sentences.",
    instructions: "Read each sentence carefully and pick the vocabulary word that best fits the context.",
  },
  {
    id: "grammar_quiz",
    title: "Grammar Quiz",
    description: "Test your command of verb tenses, prepositions, subject-verb agreement, and articles.",
    instructions: "Select the grammatically accurate option to complete or fix each prompt.",
  },
  {
    id: "fill_in_blanks",
    title: "Fill in the Blanks",
    description: "Complete spoken and written phrases with the natural connector or preposition.",
    instructions: "Pick the missing word that makes the sentence sound natural and grammatically sound.",
  },
  {
    id: "sentence_correction",
    title: "Sentence Correction",
    description: "Spot common ESL mistakes and choose the properly corrected full sentence.",
    instructions: "Identify the sentence that fixes the grammar or punctuation error without changing meaning.",
  },
  {
    id: "word_meaning_challenge",
    title: "Word Meaning Challenge",
    description: "Match high-impact English words to their plain-English definitions and synonyms.",
    instructions: "Choose the definition or closest synonym for the highlighted target word.",
  },
];

export const PRACTICE_QUESTIONS_BANK: GameQuestion[] = [
  // Vocabulary Quiz
  {
    id: "vq-1",
    gameType: "vocabulary_quiz",
    difficulty: "beginner",
    prompt: "Before submitting your essay, remember to _____ your spelling and punctuation.",
    options: ["verify", "ignore", "hesitate", "borrow"],
    correctIndex: 0,
    explanation: "'Verify' means to check and confirm that something is accurate or true.",
  },
  {
    id: "vq-2",
    gameType: "vocabulary_quiz",
    difficulty: "beginner",
    prompt: "Working together as a team helped us _____ smoothly on the science project.",
    options: ["collaborate", "complain", "interrupt", "delay"],
    correctIndex: 0,
    explanation: "'Collaborate' means to work jointly with others toward a shared goal.",
  },
  {
    id: "vq-3",
    gameType: "vocabulary_quiz",
    difficulty: "intermediate",
    prompt: "Because the meeting was short, she gave a _____ summary in under two minutes.",
    options: ["concise", "chaotic", "fragile", "ambiguous"],
    correctIndex: 0,
    explanation: "'Concise' means giving key information clearly in just a few words.",
  },
  {
    id: "vq-4",
    gameType: "vocabulary_quiz",
    difficulty: "intermediate",
    prompt: "His calm and _____ tone helped convince the client to approve the proposal.",
    options: ["persuasive", "reluctant", "passive", "obscure"],
    correctIndex: 0,
    explanation: "'Persuasive' describes speaking or writing that effectively convinces listeners.",
  },
  {
    id: "vq-5",
    gameType: "vocabulary_quiz",
    difficulty: "advanced",
    prompt: "Rather than arguing about theory, the manager proposed a _____ plan we could launch today.",
    options: ["pragmatic", "redundant", "ephemeral", "arbitrary"],
    correctIndex: 0,
    explanation: "'Pragmatic' means dealing with matters sensibly and practically.",
  },
  {
    id: "vq-6",
    gameType: "vocabulary_quiz",
    difficulty: "advanced",
    prompt: "Skilled diplomats pay close attention to every _____ in a speaker's choice of words.",
    options: ["nuance", "obstacle", "deficit", "verdict"],
    correctIndex: 0,
    explanation: "A 'nuance' is a subtle distinction in meaning, tone, or expression.",
  },

  // Grammar Quiz
  {
    id: "gq-1",
    gameType: "grammar_quiz",
    difficulty: "beginner",
    prompt: "Which sentence uses the past tense correctly?",
    options: [
      "Yesterday I went to the library to study.",
      "Yesterday I go to the library to study.",
      "Yesterday I gone to the library to study.",
      "Yesterday I going to the library to study.",
    ],
    correctIndex: 0,
    explanation: "'Went' is the correct irregular past tense form of 'go' for an action completed yesterday.",
  },
  {
    id: "gq-2",
    gameType: "grammar_quiz",
    difficulty: "beginner",
    prompt: "Choose the sentence with correct subject-verb agreement:",
    options: [
      "Each of the students has a speaking topic.",
      "Each of the students have a speaking topic.",
      "Each of the student have a speaking topic.",
      "Each of the students are having a speaking topic.",
    ],
    correctIndex: 0,
    explanation: "'Each' is singular, so it takes the singular verb 'has'.",
  },
  {
    id: "gq-3",
    gameType: "grammar_quiz",
    difficulty: "intermediate",
    prompt: "Select the correct conditional sentence:",
    options: [
      "If I practice every morning, my fluency will improve.",
      "If I will practice every morning, my fluency improves.",
      "If I practiced every morning, my fluency will improve.",
      "If I practicing every morning, my fluency improve.",
    ],
    correctIndex: 0,
    explanation: "First conditional uses 'If + present simple, will + base verb' for real future outcomes.",
  },
  {
    id: "gq-4",
    gameType: "grammar_quiz",
    difficulty: "intermediate",
    prompt: "Which sentence correctly uses 'since' vs. 'for'?",
    options: [
      "She has lived in Bengaluru for three years.",
      "She has lived in Bengaluru since three years.",
      "She lives in Bengaluru since three years.",
      "She is living in Bengaluru for 2023.",
    ],
    correctIndex: 0,
    explanation: "Use 'for' with a duration of time (three years) and 'since' with a starting point (2023).",
  },
  {
    id: "gq-5",
    gameType: "grammar_quiz",
    difficulty: "advanced",
    prompt: "Choose the sentence with parallel structure:",
    options: [
      "Effective speakers organize ideas clearly, choose precise words, and maintain steady pacing.",
      "Effective speakers organize ideas clearly, choosing precise words, and to maintain steady pacing.",
      "Effective speakers organize ideas clearly, choose precise words, and maintaining steady pacing.",
      "Effective speakers organizing ideas clearly, choose precise words, and maintain steady pacing.",
    ],
    correctIndex: 0,
    explanation: "Parallel structure keeps all three verbs in the same base form: organize, choose, and maintain.",
  },
  {
    id: "gq-6",
    gameType: "grammar_quiz",
    difficulty: "advanced",
    prompt: "Select the grammatically sound sentence:",
    options: [
      "Neither the manager nor the interns were expecting the sudden change.",
      "Neither the manager nor the interns was expecting the sudden change.",
      "Neither the manager or the interns were expecting the sudden change.",
      "Neither the manager nor the interns is expecting the sudden change.",
    ],
    correctIndex: 0,
    explanation: "With 'neither ... nor', the verb agrees with the closer noun ('interns' -> 'were').",
  },

  // Fill in the Blanks
  {
    id: "fb-1",
    gameType: "fill_in_blanks",
    difficulty: "beginner",
    prompt: "I am looking forward _____ meeting the hiring team next Tuesday.",
    options: ["to", "for", "at", "with"],
    correctIndex: 0,
    explanation: "The fixed expression is 'look forward to' followed by a noun or -ing verb.",
  },
  {
    id: "fb-2",
    gameType: "fill_in_blanks",
    difficulty: "beginner",
    prompt: "She called me to ask _____ the interview schedule had changed.",
    options: ["whether", "which", "whom", "whose"],
    correctIndex: 0,
    explanation: "'Whether' introduces a yes/no indirect question.",
  },
  {
    id: "fb-3",
    gameType: "fill_in_blanks",
    difficulty: "intermediate",
    prompt: "_____ the technical glitch at the start, the webinar finished on time.",
    options: ["Despite", "Although", "Because", "Unless"],
    correctIndex: 0,
    explanation: "'Despite' is followed by a noun phrase ('the technical glitch'), whereas 'Although' needs a full clause.",
  },
  {
    id: "fb-4",
    gameType: "fill_in_blanks",
    difficulty: "intermediate",
    prompt: "Could you please explain that point _____ a concrete example?",
    options: ["with", "into", "among", "upon"],
    correctIndex: 0,
    explanation: "'Explain something with an example' is the natural prepositional pairing.",
  },
  {
    id: "fb-5",
    gameType: "fill_in_blanks",
    difficulty: "advanced",
    prompt: "Had we finalized the slides earlier, we _____ more time for rehearsal.",
    options: ["would have had", "will have", "had", "would have"],
    correctIndex: 0,
    explanation: "Inverted third conditional ('Had we...') pairs with 'would have + past participle' for past hypotheticals.",
  },
  {
    id: "fb-6",
    gameType: "fill_in_blanks",
    difficulty: "advanced",
    prompt: "The proposal was well researched; _____, the committee requested clearer budget projections.",
    options: ["nonetheless", "moreover", "similarly", "therefore"],
    correctIndex: 0,
    explanation: "'Nonetheless' signals a contrast between the positive research and the request for revisions.",
  },

  // Sentence Correction
  {
    id: "sc-1",
    gameType: "sentence_correction",
    difficulty: "beginner",
    prompt: "Fix: 'He don't like speaking in front of large crowds.'",
    options: [
      "He doesn't like speaking in front of large crowds.",
      "He not like speaking in front of large crowds.",
      "He don't likes speaking in front of large crowds.",
      "He isn't like speaking in front of large crowds.",
    ],
    correctIndex: 0,
    explanation: "Third-person singular ('He') uses 'doesn't' instead of 'don't' in simple present.",
  },
  {
    id: "sc-2",
    gameType: "sentence_correction",
    difficulty: "beginner",
    prompt: "Fix: 'I came here for improve my English communication.'",
    options: [
      "I came here to improve my English communication.",
      "I came here for improving my English communication.",
      "I came here improve my English communication.",
      "I come here for improve my English communication.",
    ],
    correctIndex: 0,
    explanation: "Use the infinitive 'to + base verb' ('to improve') to express purpose.",
  },
  {
    id: "sc-3",
    gameType: "sentence_correction",
    difficulty: "intermediate",
    prompt: "Fix: 'Please revert back to me with your valuable feedbacks.'",
    options: [
      "Please get back to me with your valuable feedback.",
      "Please revert back to me with your valuable feedback.",
      "Please return back to me with your valuable feedbacks.",
      "Please reply me back with your feedbacks.",
    ],
    correctIndex: 0,
    explanation: "'Feedback' is uncountable (never 'feedbacks'), and 'get back to me' is natural instead of the redundant 'revert back'.",
  },
  {
    id: "sc-4",
    gameType: "sentence_correction",
    difficulty: "intermediate",
    prompt: "Fix: 'Although she was nervous, but she delivered a clear presentation.'",
    options: [
      "Although she was nervous, she delivered a clear presentation.",
      "Although she was nervous, so she delivered a clear presentation.",
      "Because she was nervous, but she delivered a clear presentation.",
      "Despite she was nervous, she delivered a clear presentation.",
    ],
    correctIndex: 0,
    explanation: "Do not use 'Although' and 'but' together in the same sentence.",
  },
  {
    id: "sc-5",
    gameType: "sentence_correction",
    difficulty: "advanced",
    prompt: "Fix: 'The data shows that fewer people attended, which is concerning, we should investigate.'",
    options: [
      "The data shows that fewer people attended, which is concerning; therefore, we should investigate.",
      "The data shows that fewer people attended, which is concerning, we should investigate.",
      "The data show fewer people attended, that is concerning, we should investigate.",
      "The data showing fewer people attended, which is concerning, we should investigate.",
    ],
    correctIndex: 0,
    explanation: "Joining two independent clauses with only a comma creates a comma splice; use a semicolon and transition.",
  },
  {
    id: "sc-6",
    gameType: "sentence_correction",
    difficulty: "advanced",
    prompt: "Fix: 'Walking into the auditorium, the microphone was already turned on.'",
    options: [
      "As I walked into the auditorium, I noticed the microphone was already turned on.",
      "Walking into the auditorium, the microphone turned on.",
      "Walking into the auditorium, it was already turned on the microphone.",
      "Having walked into the auditorium, the microphone was already turned on.",
    ],
    correctIndex: 0,
    explanation: "Fixes the dangling modifier ('Walking into the auditorium' could not modify 'the microphone').",
  },

  // Word Meaning Challenge
  {
    id: "wm-1",
    gameType: "word_meaning_challenge",
    difficulty: "beginner",
    prompt: "What is the best meaning of the word 'clarify'?",
    options: [
      "To make an idea easier to understand",
      "To hide an important detail",
      "To speak as fast as possible",
      "To disagree politely",
    ],
    correctIndex: 0,
    explanation: "'Clarify' means to clear up confusion and explain something clearly.",
  },
  {
    id: "wm-2",
    gameType: "word_meaning_challenge",
    difficulty: "beginner",
    prompt: "Which word is closest in meaning to 'hesitate'?",
    options: ["Pause", "Accelerate", "Celebrate", "Confirm"],
    correctIndex: 0,
    explanation: "'Hesitate' means to pause briefly because of uncertainty.",
  },
  {
    id: "wm-3",
    gameType: "word_meaning_challenge",
    difficulty: "intermediate",
    prompt: "What does 'articulate' mean when describing a speaker?",
    options: [
      "Able to express thoughts clearly and fluently",
      "Speaking only in technical jargon",
      "Memorizing a script word for word",
      "Using very loud volume",
    ],
    correctIndex: 0,
    explanation: "An 'articulate' speaker expresses ideas clearly, logically, and smoothly.",
  },
  {
    id: "wm-4",
    gameType: "word_meaning_challenge",
    difficulty: "intermediate",
    prompt: "Which synonym best matches 'resilient'?",
    options: ["Adaptable", "Fragile", "Indifferent", "Impulsive"],
    correctIndex: 0,
    explanation: "'Resilient' refers to recovering quickly from challenges and adapting well.",
  },
  {
    id: "wm-5",
    gameType: "word_meaning_challenge",
    difficulty: "advanced",
    prompt: "What does 'ubiquitous' mean?",
    options: [
      "Found or appearing everywhere",
      "Rarely seen outside universities",
      "Completely outdated",
      "Hard to pronounce",
    ],
    correctIndex: 0,
    explanation: "'Ubiquitous' describes something that seems to be present everywhere at once.",
  },
  {
    id: "wm-6",
    gameType: "word_meaning_challenge",
    difficulty: "advanced",
    prompt: "What does 'mitigate' mean in a policy or workplace discussion?",
    options: [
      "To make something harmful or severe less intense",
      "To postpone a decision indefinitely",
      "To measure exact financial profit",
      "To transfer responsibility to someone else",
    ],
    correctIndex: 0,
    explanation: "'Mitigate' means to reduce the severity, pain, or risk of something.",
  },
];
