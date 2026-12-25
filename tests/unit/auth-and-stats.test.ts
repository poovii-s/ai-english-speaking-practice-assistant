import { describe, it, expect, beforeEach } from "vitest";
import { hashPassword, verifyPassword, hashToken } from "@/lib/auth/password";
import { calculateStreak } from "@/lib/db/repositories/statsRepository";
import { checkRateLimit, clearRateLimitBuckets } from "@/lib/auth/rateLimit";

describe("Authentication & Password Hashing", () => {
  it("hashes passwords with scrypt and verifies valid passwords only", async () => {
    const hash = await hashPassword("SecurePass123");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(hash).not.toContain("SecurePass123");

    expect(await verifyPassword("SecurePass123", hash)).toBe(true);
    expect(await verifyPassword("WrongPass123", hash)).toBe(false);
    expect(await verifyPassword("SecurePass123", "malformed-hash")).toBe(false);
  });

  it("produces deterministic HMAC token hashes", () => {
    const h1 = hashToken("sample-token");
    const h2 = hashToken("sample-token");
    const h3 = hashToken("different-token");
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1.length).toBe(64);
  });
});

describe("Learning Streak Calculation", () => {
  it("returns 0 for empty activity", () => {
    expect(calculateStreak([], "2026-12-23")).toBe(0);
  });

  it("counts consecutive days ending today or yesterday", () => {
    expect(calculateStreak(["2026-12-23", "2026-12-22", "2026-12-21"], "2026-12-23")).toBe(3);
    expect(calculateStreak(["2026-12-22", "2026-12-21"], "2026-12-23")).toBe(2);
  });

  it("resets streak to 0 if last activity is older than yesterday", () => {
    expect(calculateStreak(["2026-12-20", "2026-12-19"], "2026-12-23")).toBe(0);
  });

  it("stops counting at gaps", () => {
    expect(
      calculateStreak(["2026-12-23", "2026-12-22", "2026-12-20", "2026-12-19"], "2026-12-23")
    ).toBe(2);
  });
});

describe("Rate Limiter", () => {
  beforeEach(() => {
    clearRateLimitBuckets();
  });

  it("enforces maxRequests within the window", () => {
    const r1 = checkRateLimit("test-key", 2, 60_000);
    const r2 = checkRateLimit("test-key", 2, 60_000);
    const r3 = checkRateLimit("test-key", 2, 60_000);
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);
  });
});
