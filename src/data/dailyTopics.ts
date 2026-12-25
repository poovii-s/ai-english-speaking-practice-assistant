import type { DifficultyLevel } from "@/lib/ai/schemas";

export const TOPIC_CATEGORIES = [
  "Daily Life",
  "Education",
  "Technology",
  "Career",
  "Health",
  "Travel",
  "Environment",
  "Personal Experiences",
  "Social Issues",
  "Communication Skills",
] as const;

export type TopicCategory = (typeof TOPIC_CATEGORIES)[number];

export interface DailyTopic {
  id: string;
  title: string;
  category: TopicCategory;
  difficulty: DifficultyLevel;
  description: string;
  suggestedPoints: string[];
  usefulVocabulary: Array<{ word: string; meaning: string }>;
  speakingInstructions: string;
  estimatedMinutes: number;
}

export const DAILY_TOPICS: DailyTopic[] = [
  {
    id: "daily-morning-routine",
    title: "My Morning Routine and Productivity Habits",
    category: "Daily Life",
    difficulty: "beginner",
    description: "Describe how your morning starts and which habits help you feel energized and organized.",
    suggestedPoints: [
      "What time you usually wake up and why",
      "Two habits that prepare you for the day",
      "One habit you want to improve next month",
    ],
    usefulVocabulary: [
      { word: "consistent", meaning: "happening in the same reliable way over time" },
      { word: "energized", meaning: "feeling full of energy and ready to act" },
      { word: "prioritize", meaning: "to decide which tasks are most important" },
    ],
    speakingInstructions: "Use simple present tense for daily habits and clear time connectors like First, After that, and Finally.",
    estimatedMinutes: 2,
  },
  {
    id: "education-online-vs-classroom",
    title: "Online Learning vs. Traditional Classrooms",
    category: "Education",
    difficulty: "intermediate",
    description: "Compare learning through digital platforms with attending in-person university or school classes.",
    suggestedPoints: [
      "Flexibility and self-paced study benefits of online courses",
      "Social connection and accountability in physical classrooms",
      "Which hybrid format works best for your learning style",
    ],
    usefulVocabulary: [
      { word: "curriculum", meaning: "the set of subjects and lessons taught in a course" },
      { word: "engagement", meaning: "active attention and participation in an activity" },
      { word: "self-disciplined", meaning: "able to stay focused without external supervision" },
    ],
    speakingInstructions: "Practice contrast transitions such as On the one hand, However, and In my experience.",
    estimatedMinutes: 3,
  },
  {
    id: "tech-ai-everyday-work",
    title: "How Artificial Intelligence Is Changing Everyday Work",
    category: "Technology",
    difficulty: "advanced",
    description: "Evaluate both the productivity gains and ethical responsibilities of modern AI tools in workplaces.",
    suggestedPoints: [
      "Examples of repetitive tasks automated by AI assistants",
      "Why human judgment, empathy, and verification remain essential",
      "Skills professionals should develop to stay adaptable",
    ],
    usefulVocabulary: [
      { word: "augmentation", meaning: "enhancing human capability rather than replacing it" },
      { word: "oversight", meaning: "careful supervision to ensure accuracy and safety" },
      { word: "adaptability", meaning: "the ability to adjust quickly to new conditions" },
    ],
    speakingInstructions: "Structure your answer with a clear thesis, concrete workplace examples, and a balanced conclusion.",
    estimatedMinutes: 3,
  },
  {
    id: "career-handling-feedback",
    title: "Responding Constructively to Workplace Feedback",
    category: "Career",
    difficulty: "intermediate",
    description: "Explain how to receive criticism professionally and turn feedback into measurable growth.",
    suggestedPoints: [
      "Why staying calm and listening carefully matters",
      "Asking clarifying questions to understand expectations",
      "A time when feedback helped you improve a project",
    ],
    usefulVocabulary: [
      { word: "constructive", meaning: "helpful and intended to improve something" },
      { word: "clarify", meaning: "to make a statement or requirement easier to understand" },
      { word: "accountability", meaning: "taking ownership for your work and outcomes" },
    ],
    speakingInstructions: "Speak in a calm, confident tone and use a brief STAR-style example if possible.",
    estimatedMinutes: 2,
  },
  {
    id: "health-digital-wellbeing",
    title: "Balancing Screen Time and Physical Health",
    category: "Health",
    difficulty: "beginner",
    description: "Talk about practical ways students and office workers can protect their eyes, sleep, and posture.",
    suggestedPoints: [
      "How many hours a day you spend on screens",
      "Simple breaks or stretching routines you follow",
      "Why stepping away from phones before sleep helps",
    ],
    usefulVocabulary: [
      { word: "well-being", meaning: "the state of being healthy, comfortable, and happy" },
      { word: "fatigue", meaning: "extreme tiredness after mental or physical effort" },
      { word: "moderation", meaning: "avoiding extremes and keeping healthy balance" },
    ],
    speakingInstructions: "Aim for clear, complete sentences and give 2-3 practical tips.",
    estimatedMinutes: 2,
  },
  {
    id: "travel-cultural-lessons",
    title: "What Traveling Teaches Us About Other Cultures",
    category: "Travel",
    difficulty: "intermediate",
    description: "Reflect on how visiting unfamiliar places broadens perspective and improves communication.",
    suggestedPoints: [
      "A memorable cultural difference in food, greeting, or etiquette",
      "Navigating a language barrier with patience",
      "A place you hope to visit and why",
    ],
    usefulVocabulary: [
      { word: "hospitality", meaning: "warm and generous welcome to guests or visitors" },
      { word: "perspective", meaning: "a particular way of viewing or understanding life" },
      { word: "itinerary", meaning: "a planned route or schedule for a journey" },
    ],
    speakingInstructions: "Use past tense accurately when sharing a travel story and descriptive adjectives to paint the scene.",
    estimatedMinutes: 3,
  },
  {
    id: "environment-sustainable-cities",
    title: "Making Modern Cities Greener and More Sustainable",
    category: "Environment",
    difficulty: "advanced",
    description: "Discuss urban policies like public transit, green spaces, and waste reduction.",
    suggestedPoints: [
      "Environmental challenges in rapidly growing cities",
      "How reliable public transportation reduces emissions",
      "Individual vs. municipal responsibility in sustainability",
    ],
    usefulVocabulary: [
      { word: "infrastructure", meaning: "basic systems such as transit, power, and water networks" },
      { word: "mitigate", meaning: "to make something harmful less severe" },
      { word: "renewable", meaning: "naturally replenished and not depleted when used" },
    ],
    speakingInstructions: "Connect causes and effects using phrases like Consequently, As a result, and In the long term.",
    estimatedMinutes: 3,
  },
  {
    id: "personal-overcoming-challenge",
    title: "A Challenge That Helped Me Grow Stronger",
    category: "Personal Experiences",
    difficulty: "beginner",
    description: "Share a personal obstacle from school, work, or daily life and what you learned from it.",
    suggestedPoints: [
      "What the challenge was and why it felt difficult",
      "Steps you took to solve or endure it",
      "The lesson you still remember today",
    ],
    usefulVocabulary: [
      { word: "resilience", meaning: "the ability to recover quickly from difficulties" },
      { word: "determined", meaning: "having a strong decision to succeed despite obstacles" },
      { word: "breakthrough", meaning: "an important moment of sudden progress" },
    ],
    speakingInstructions: "Tell your story in chronological order: beginning, turning point, and outcome.",
    estimatedMinutes: 2,
  },
  {
    id: "social-digital-misinformation",
    title: "Media Literacy in the Age of Social Networks",
    category: "Social Issues",
    difficulty: "advanced",
    description: "Examine why critical thinking and source verification matter when consuming news online.",
    suggestedPoints: [
      "Why sensational headlines spread faster than verified facts",
      "Practical habits for fact-checking before sharing posts",
      "The role of schools in teaching media literacy",
    ],
    usefulVocabulary: [
      { word: "credible", meaning: "able to be trusted and believed based on evidence" },
      { word: "bias", meaning: "an unfair inclination for or against an idea" },
      { word: "verify", meaning: "to check and confirm that information is true" },
    ],
    speakingInstructions: "Maintain an objective, analytical tone and support claims with clear reasoning.",
    estimatedMinutes: 3,
  },
  {
    id: "comm-active-listening",
    title: "The Power of Active Listening in Conversations",
    category: "Communication Skills",
    difficulty: "intermediate",
    description: "Explain why listening attentively is just as important as speaking fluently in professional life.",
    suggestedPoints: [
      "The difference between waiting to speak and truly listening",
      "Non-verbal cues and paraphrasing to show understanding",
      "How active listening prevents misunderstandings in teams",
    ],
    usefulVocabulary: [
      { word: "empathy", meaning: "understanding and sharing another person's feelings" },
      { word: "paraphrase", meaning: "restating someone else's idea in your own words" },
      { word: "rapport", meaning: "a friendly, trusting connection between people" },
    ],
    speakingInstructions: "Pause naturally between ideas and summarize your key takeaway clearly at the end.",
    estimatedMinutes: 2,
  },
  {
    id: "career-interview-strengths",
    title: "Talking About Your Strengths in a Job Interview",
    category: "Career",
    difficulty: "beginner",
    description: "Practice presenting two core strengths clearly without sounding arrogant or vague.",
    suggestedPoints: [
      "State one technical or practical strength",
      "Give a short example showing that strength in action",
      "Connect it to how you help a team succeed",
    ],
    usefulVocabulary: [
      { word: "collaborative", meaning: "working well together with other people" },
      { word: "reliable", meaning: "consistently trustworthy and dependable" },
      { word: "contribute", meaning: "to add value toward a shared goal" },
    ],
    speakingInstructions: "Keep your delivery steady and enthusiastic, imagining you are speaking directly to an interviewer.",
    estimatedMinutes: 2,
  },
  {
    id: "tech-remote-collaboration",
    title: "Effective Communication in Remote and Hybrid Teams",
    category: "Technology",
    difficulty: "intermediate",
    description: "Discuss tools and habits that keep distributed teams aligned across time zones.",
    suggestedPoints: [
      "Why written clarity matters more when working remotely",
      "Balancing quick video calls with focused deep-work time",
      "Building trust when teammates rarely meet in person",
    ],
    usefulVocabulary: [
      { word: "asynchronous", meaning: "happening at different times rather than live" },
      { word: "alignment", meaning: "shared understanding of goals and priorities" },
      { word: "transparent", meaning: "open, clear, and easy for everyone to see" },
    ],
    speakingInstructions: "Use structured signposting like First, Second, and To wrap up.",
    estimatedMinutes: 2,
  },
];
