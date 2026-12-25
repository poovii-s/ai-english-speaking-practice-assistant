export interface ConversationScenarioItem {
  id: string;
  title: string;
  description: string;
  tutorRole: string;
  openingPrompt: string;
  suggestedLevel: "beginner" | "intermediate" | "advanced";
}

export const CONVERSATION_SCENARIOS: ConversationScenarioItem[] = [
  {
    id: "self-introduction",
    title: "Self Introduction",
    description: "Practice introducing your background, studies, hobbies, and career goals naturally.",
    tutorRole: "Friendly networking partner",
    openingPrompt: "Hello! Nice to meet you today. Could you tell me a little bit about yourself and what you are currently working on or studying?",
    suggestedLevel: "beginner",
  },
  {
    id: "job-interview",
    title: "Job Interview",
    description: "Simulate behavioral and technical interview questions with structured, confident answers.",
    tutorRole: "Hiring manager",
    openingPrompt: "Welcome to the interview! Thank you for coming in today. To get started, why are you interested in this role, and what strength makes you a strong fit?",
    suggestedLevel: "intermediate",
  },
  {
    id: "college-conversation",
    title: "College Conversation",
    description: "Discuss coursework, group projects, professors, and campus life with classmates.",
    tutorRole: "University classmate",
    openingPrompt: "Hey! How are your classes going this semester? Have you started working on the upcoming group presentation yet?",
    suggestedLevel: "beginner",
  },
  {
    id: "workplace-communication",
    title: "Workplace Communication",
    description: "Navigate standup updates, deadline negotiations, and collaborative team discussions.",
    tutorRole: "Project team lead",
    openingPrompt: "Good morning! Before our sprint review, could you give me a quick update on your current task and let me know if anything is blocking your progress?",
    suggestedLevel: "intermediate",
  },
  {
    id: "ordering-food",
    title: "Ordering Food",
    description: "Order meals politely, ask about ingredients or dietary options, and handle customizations.",
    tutorRole: "Restaurant server",
    openingPrompt: "Good evening and welcome! Can I start you off with something to drink, or would you like a few recommendations from today's specials?",
    suggestedLevel: "beginner",
  },
  {
    id: "shopping",
    title: "Shopping",
    description: "Ask for sizes, compare product features, inquire about discounts, and handle returns.",
    tutorRole: "Store associate",
    openingPrompt: "Hi there! Welcome to our store. Are you looking for anything specific today, or just browsing around?",
    suggestedLevel: "beginner",
  },
  {
    id: "travel",
    title: "Travel",
    description: "Handle airport check-in, hotel reservations, directions, and unexpected itinerary changes.",
    tutorRole: "Hotel & travel concierge",
    openingPrompt: "Welcome! I would be happy to assist with your stay and local travel plans. Where are you visiting from, and what would you like to explore first?",
    suggestedLevel: "intermediate",
  },
  {
    id: "everyday-conversations",
    title: "Everyday Conversations",
    description: "Build natural small talk about weekend plans, movies, routines, and shared interests.",
    tutorRole: "Friendly neighbor",
    openingPrompt: "Hi! It is great to catch up. How has your week been so far, and do you have any plans for the weekend?",
    suggestedLevel: "beginner",
  },
  {
    id: "group-discussion",
    title: "Group Discussion",
    description: "Express opinions diplomatically, agree or disagree respectfully, and summarize viewpoints.",
    tutorRole: "Discussion moderator",
    openingPrompt: "Today our panel is discussing whether remote work improves productivity or weakens team collaboration. What is your perspective on this?",
    suggestedLevel: "advanced",
  },
];
