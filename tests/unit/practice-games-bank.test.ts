import { describe, it, expect } from "vitest";
import {
  PRACTICE_GAMES_META,
  PRACTICE_QUESTIONS_BANK,
} from "@/data/practiceGamesBank";
import { DAILY_TOPICS, TOPIC_CATEGORIES } from "@/data/dailyTopics";
import { DAILY_VOCABULARY_SEED } from "@/data/vocabularySeed";

describe("Domain Data Integrity", () => {
  it("provides all 5 practice game types with valid, unique questions", () => {
    expect(PRACTICE_GAMES_META).toHaveLength(5);
    const ids = new Set<string>();

    for (const meta of PRACTICE_GAMES_META) {
      const qs = PRACTICE_QUESTIONS_BANK.filter((q) => q.gameType === meta.id);
      expect(qs.length).toBeGreaterThanOrEqual(4);
      for (const q of qs) {
        expect(ids.has(q.id)).toBe(false);
        ids.add(q.id);
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.explanation.trim().length).toBeGreaterThan(5);
      }
    }
  });

  it("covers all 10 required daily speaking topic categories", () => {
    expect(TOPIC_CATEGORIES).toHaveLength(10);
    for (const cat of TOPIC_CATEGORIES) {
      const matching = DAILY_TOPICS.filter((t) => t.category === cat);
      expect(matching.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("includes vocabulary seed entries across beginner, intermediate, and advanced levels", () => {
    const levels = new Set(DAILY_VOCABULARY_SEED.map((v) => v.difficulty));
    expect(levels.has("beginner")).toBe(true);
    expect(levels.has("intermediate")).toBe(true);
    expect(levels.has("advanced")).toBe(true);
  });
});
