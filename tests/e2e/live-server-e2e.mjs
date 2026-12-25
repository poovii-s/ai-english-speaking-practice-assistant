import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = 3456;
const BASE = `http://127.0.0.1:${PORT}`;
const TEST_PG_DIR = path.join(process.cwd(), "data", "e2e-pgdata");

if (fs.existsSync(TEST_PG_DIR)) {
  fs.rmSync(TEST_PG_DIR, { recursive: true, force: true });
}

function parseCookieHeader(setCookieHeader) {
  if (!setCookieHeader) return "";
  return setCookieHeader.split(";")[0];
}

async function waitForServer(url, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error("Timed out waiting for Next.js production server");
}

async function runE2E() {
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      PGLITE_DATA_DIR: TEST_PG_DIR,
      GEMINI_API_KEY: "",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
      AZURE_SPEECH_KEY: "",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stderr = "";
  server.stderr.on("data", (d) => {
    stderr += d.toString();
  });

  try {
    await waitForServer(BASE);
    console.log("✓ Production server started and /api/health responded");

    // 1. Health & Protected Routes
    const healthRes = await fetch(`${BASE}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.services.database.connected, true);
    assert.equal(health.services.ai.configured, false);
    assert.equal(health.services.acousticPronunciation.configured, false);

    const unauthDash = await fetch(`${BASE}/api/dashboard`);
    assert.equal(unauthDash.status, 401);

    const unauthPage = await fetch(`${BASE}/dashboard`, { redirect: "manual" });
    assert.equal(unauthPage.status, 307);
    assert.ok(unauthPage.headers.get("location")?.includes("/login"));
    console.log("✓ Unauthenticated route protection verified");

    // 2. Registration validation & success
    const badReg = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "A", email: "bad", password: "123" }),
    });
    assert.equal(badReg.status, 400);

    const regRes = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "E2E Learner",
        email: "e2e@example.com",
        password: "Password123",
        proficiencyLevel: "intermediate",
      }),
    });
    assert.equal(regRes.status, 201);
    let cookie = parseCookieHeader(regRes.headers.get("set-cookie"));
    assert.ok(cookie.startsWith("eng_coach_session="));

    // Duplicate registration rejected
    const dupReg = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "E2E Learner",
        email: "e2e@example.com",
        password: "Password123",
      }),
    });
    assert.equal(dupReg.status, 409);
    console.log("✓ User registration & duplicate protection verified");

    // 3. Logout & Login
    const logoutRes = await fetch(`${BASE}/api/auth/logout`, {
      method: "POST",
      headers: { Cookie: cookie },
    });
    assert.equal(logoutRes.status, 200);

    const afterLogoutMe = await fetch(`${BASE}/api/auth/me`, {
      headers: { Cookie: cookie },
    });
    assert.equal(afterLogoutMe.status, 401);

    const badLogin = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "e2e@example.com", password: "WrongPassword1" }),
    });
    assert.equal(badLogin.status, 401);

    const loginRes = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "e2e@example.com", password: "Password123" }),
    });
    assert.equal(loginRes.status, 200);
    cookie = parseCookieHeader(loginRes.headers.get("set-cookie"));
    console.log("✓ Logout & Login session lifecycle verified");

    // 4. Empty state Dashboard
    const emptyDashRes = await fetch(`${BASE}/api/dashboard`, { headers: { Cookie: cookie } });
    assert.equal(emptyDashRes.status, 200);
    const emptyDash = await emptyDashRes.json();
    assert.equal(emptyDash.stats.totalPracticeSessions, 0);
    assert.equal(emptyDash.stats.averagePerformance, null);
    assert.equal(emptyDash.recentActivities.length, 0);
    console.log("✓ Empty dashboard state verified (no fabricated stats)");

    // 5. Daily Topics completion
    const topicsRes = await fetch(`${BASE}/api/topics`, { headers: { Cookie: cookie } });
    assert.equal(topicsRes.status, 200);
    const topicsJson = await topicsRes.json();
    assert.ok(topicsJson.topics.length >= 10);

    const completeTopicRes = await fetch(`${BASE}/api/topics`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ topicId: topicsJson.topics[0].id, durationSeconds: 120 }),
    });
    assert.equal(completeTopicRes.status, 200);
    console.log("✓ Daily Topics listing & completion persistence verified");

    // 6. Vocabulary Save, Update Mastery, Delete
    const saveVocabRes = await fetch(`${BASE}/api/vocabulary`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        word: "articulate",
        partOfSpeech: "adjective",
        meaning: "Expressing ideas clearly",
        simpleExplanation: "Clear and well-structured speaking",
        exampleSentence: "She was articulate in the interview.",
        synonyms: ["clear", "eloquent"],
        difficulty: "intermediate",
      }),
    });
    assert.equal(saveVocabRes.status, 201);
    const savedVocab = await saveVocabRes.json();

    const patchVocabRes = await fetch(`${BASE}/api/vocabulary/${savedVocab.word.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ masteryLevel: 3 }),
    });
    assert.equal(patchVocabRes.status, 200);

    const listVocabRes = await fetch(`${BASE}/api/vocabulary`, { headers: { Cookie: cookie } });
    const listVocab = await listVocabRes.json();
    assert.equal(listVocab.savedWords.length, 1);
    assert.equal(listVocab.savedWords[0].masteryLevel, 3);
    console.log("✓ Vocabulary save & mastery persistence verified");

    // 7. Practice Games Quiz Submission & Server-side Scoring
    const gamesRes = await fetch(`${BASE}/api/games?gameType=grammar_quiz`, {
      headers: { Cookie: cookie },
    });
    assert.equal(gamesRes.status, 200);
    const gamesJson = await gamesRes.json();
    assert.ok(gamesJson.questions.length >= 4);

    const submitGameRes = await fetch(`${BASE}/api/games`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        gameType: "grammar_quiz",
        difficulty: "all",
        durationSeconds: 45,
        answers: gamesJson.questions.map((q) => ({ questionId: q.id, selectedIndex: 0 })),
      }),
    });
    assert.equal(submitGameRes.status, 201);
    const gameSummary = await submitGameRes.json();
    assert.equal(gameSummary.scorePercentage, 100);
    console.log("✓ Practice Games quiz scoring & persistence verified");

    // 8. Honest AI Error Handling when GEMINI_API_KEY is unconfigured
    const grammarErr = await fetch(`${BASE}/api/grammar`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ text: "Yesterday I go to class." }),
    });
    assert.equal(grammarErr.status, 503);
    const grammarErrJson = await grammarErr.json();
    assert.equal(grammarErrJson.code, "AI_NOT_CONFIGURED");

    const speechErr = await fetch(`${BASE}/api/speech`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ topic: "Public Speaking Confidence" }),
    });
    assert.equal(speechErr.status, 503);
    console.log("✓ Honest AI_NOT_CONFIGURED error handling verified");

    // 9. Conversation session creation & deletion
    const convCreate = await fetch(`${BASE}/api/conversation`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ scenarioId: "job-interview", difficulty: "intermediate" }),
    });
    assert.equal(convCreate.status, 201);
    const convJson = await convCreate.json();

    const convDel = await fetch(`${BASE}/api/conversation/${convJson.session.id}`, {
      method: "DELETE",
      headers: { Cookie: cookie },
    });
    assert.equal(convDel.status, 200);
    console.log("✓ Conversation session lifecycle verified");

    // 10. Profile & Settings update & persistence
    const profPut = await fetch(`${BASE}/api/profile`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        name: "E2E Updated Learner",
        proficiencyLevel: "advanced",
        preferredDifficulty: "advanced",
        dailyPracticeTargetMinutes: 25,
        learningGoals: ["Prepare for job interviews"],
        nativeLanguage: "Tamil",
        bio: "Capstone verification",
        settings: {
          voiceAutoSubmit: true,
          preferredSpeechRate: 1.15,
          showGrammarExplanations: false,
          emailReminders: false,
        },
      }),
    });
    assert.equal(profPut.status, 200);

    const profGet = await fetch(`${BASE}/api/profile`, { headers: { Cookie: cookie } });
    const profJson = await profGet.json();
    assert.equal(profJson.profile.name, "E2E Updated Learner");
    assert.equal(profJson.profile.proficiencyLevel, "advanced");
    assert.equal(profJson.profile.dailyPracticeTargetMinutes, 25);
    assert.equal(profJson.profile.settings.voiceAutoSubmit, true);
    assert.equal(profJson.profile.settings.preferredSpeechRate, 1.15);
    assert.equal(profJson.profile.settings.showGrammarExplanations, false);

    const meRes = await fetch(`${BASE}/api/auth/me`, { headers: { Cookie: cookie } });
    const meJson = await meRes.json();
    assert.equal(meJson.user.settings.preferredSpeechRate, 1.15);
    assert.equal(meJson.user.settings.showGrammarExplanations, false);
    assert.equal(meJson.user.settings.voiceAutoSubmit, true);
    console.log("✓ Profile & settings persistence verified");

    // 11. Analytics & Dashboard reflect actual stored user activity + deterministic recommendations fallback
    const dashAfterRes = await fetch(`${BASE}/api/dashboard`, { headers: { Cookie: cookie } });
    const dashAfter = await dashAfterRes.json();
    assert.equal(dashAfter.recommendationSource, "deterministic");
    assert.ok(dashAfter.recommendedExercises.length >= 2);

    const analyticsRes = await fetch(`${BASE}/api/analytics`, { headers: { Cookie: cookie } });
    const analytics = await analyticsRes.json();
    assert.equal(analytics.summary.totalSpeakingSessions, 1);
    assert.equal(analytics.summary.vocabularyLearned, 1);
    assert.equal(analytics.summary.totalQuizzes, 1);
    assert.equal(analytics.summary.averageQuizScore, 100);
    assert.equal(analytics.summary.learningStreak, 1);
    console.log("✓ Analytics real-data aggregation verified");

    // 12. All SSR routes render cleanly with 200 OK
    const pages = [
      "/dashboard",
      "/voice-practice",
      "/topics",
      "/speech-generator",
      "/grammar-checker",
      "/vocabulary",
      "/conversation",
      "/games",
      "/analytics",
      "/profile",
    ];
    for (const p of pages) {
      const res = await fetch(`${BASE}${p}`, { headers: { Cookie: cookie } });
      assert.equal(res.status, 200, `Expected 200 for ${p}, got ${res.status}`);
      const html = await res.text();
      assert.ok(!html.includes("__next_error__"), `Found Next error boundary on ${p}`);
    }
    console.log(`✓ All ${pages.length} authenticated App Router modules rendered HTTP 200 cleanly`);
  } finally {
    server.kill();
    if (fs.existsSync(TEST_PG_DIR)) {
      fs.rmSync(TEST_PG_DIR, { recursive: true, force: true });
    }
    if (stderr.trim()) {
      console.log("[Server stderr]:", stderr.trim());
    }
  }
}

runE2E().catch((err) => {
  console.error("E2E verification failed:", err);
  process.exit(1);
});
