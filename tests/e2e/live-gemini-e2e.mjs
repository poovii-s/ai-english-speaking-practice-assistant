import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const PORT = 3457;
const BASE = `http://127.0.0.1:${PORT}`;
const TEST_PG_DIR = path.join(process.cwd(), "data", "live-gemini-qa-pgdata");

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
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error("Timed out waiting for Next.js production server");
}

async function runLiveGeminiQA() {
  const nextBin = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      PGLITE_DATA_DIR: TEST_PG_DIR,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stderr = "";
  server.stderr.on("data", (d) => {
    stderr += d.toString();
  });

  try {
    await waitForServer(BASE);
    const health = await (await fetch(`${BASE}/api/health`)).json();
    assert.equal(health.services.database.connected, true);
    assert.equal(health.services.ai.configured, true, "Expected GEMINI_API_KEY from .env.local to be active");
    console.log("✓ /api/health verified (DB connected + Gemini AI configured)");

    // Register test user
    const regRes = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Live Gemini QA",
        email: "live_gemini_qa@example.com",
        password: "Password123",
        proficiencyLevel: "intermediate",
      }),
    });
    assert.equal(regRes.status, 201);
    const cookie = parseCookieHeader(regRes.headers.get("set-cookie"));

    // 1. Dashboard AI Recommendations
    const dashRes = await fetch(`${BASE}/api/dashboard`, { headers: { Cookie: cookie } });
    assert.equal(dashRes.status, 200);
    const dash = await dashRes.json();
    assert.equal(dash.recommendationSource, "ai", "Expected live Gemini AI recommendations");
    assert.ok(dash.recommendationFocusSummary && dash.recommendationFocusSummary.length > 5);
    assert.ok(dash.recommendedExercises.length >= 2);
    console.log("✓ Dashboard AI recommendations verified:", dash.recommendationSource);

    // 2. Grammar Checker (live Gemini + DB persistence)
    const gramRes = await fetch(`${BASE}/api/grammar`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        text: "Yesterday I go to the office for submit my internship report.",
      }),
    });
    const gramJson = await gramRes.json();
    assert.equal(gramRes.status, 201, `Grammar failed (${gramRes.status}): ${JSON.stringify(gramJson)}`);
    assert.ok(gramJson.result.correctedText.length > 10);
    assert.ok(gramJson.result.errors.length >= 1);

    const gramHist = await (await fetch(`${BASE}/api/grammar`, { headers: { Cookie: cookie } })).json();
    assert.equal(gramHist.history.length, 1);
    console.log("✓ Grammar Checker live Gemini + persistence verified");

    // 3. Speech Generator (live Gemini + DB persistence)
    const speechRes = await fetch(`${BASE}/api/speech`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        topic: "Effective Team Communication",
        difficulty: "intermediate",
        durationMinutes: 2.5,
        tone: "Warm & Conversational",
        autoSave: true,
      }),
    });
    const speechJson = await speechRes.json();
    assert.equal(speechRes.status, 201, `Speech failed (${speechRes.status}): ${JSON.stringify(speechJson)}`);
    assert.ok(speechJson.speech.title.length > 3);
    assert.ok(speechJson.speech.mainContent.length > 60);

    const savedSpeeches = await (await fetch(`${BASE}/api/speech`, { headers: { Cookie: cookie } })).json();
    assert.equal(savedSpeeches.speeches.length, 1);
    console.log("✓ Speech Generator live Gemini + persistence verified");

    // 4. Vocabulary AI Lookup + Save
    const vocabLookupRes = await fetch(`${BASE}/api/vocabulary/lookup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ query: "eloquent" }),
    });
    const vocabLookup = await vocabLookupRes.json();
    assert.equal(vocabLookupRes.status, 200, `Vocab lookup failed (${vocabLookupRes.status}): ${JSON.stringify(vocabLookup)}`);
    assert.equal(vocabLookup.result.entry.word.toLowerCase(), "eloquent");
    assert.ok(vocabLookup.result.entry.synonyms.length >= 1);

    const vocabSaveRes = await fetch(`${BASE}/api/vocabulary`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify(vocabLookup.result.entry),
    });
    assert.equal(vocabSaveRes.status, 201);
    console.log("✓ Vocabulary AI lookup + save persistence verified");

    // 5. AI Conversation (live Gemini + DB persistence)
    const convCreate = await fetch(`${BASE}/api/conversation`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({ scenarioId: "job-interview", difficulty: "intermediate" }),
    });
    assert.equal(convCreate.status, 201);
    const convData = await convCreate.json();

    const convMsgRes = await fetch(`${BASE}/api/conversation/${convData.session.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        message: "I have been building TypeScript and Next.js applications for my capstone project.",
      }),
    });
    const convMsg = await convMsgRes.json();
    assert.equal(convMsgRes.status, 200, `Conversation failed (${convMsgRes.status}): ${JSON.stringify(convMsg)}`);
    assert.ok(convMsg.assistantMessage.content.length > 10);

    const convReload = await (
      await fetch(`${BASE}/api/conversation/${convData.session.id}`, { headers: { Cookie: cookie } })
    ).json();
    assert.equal(convReload.messages.length, 3);
    console.log("✓ AI Conversation live Gemini + persistence verified");

    // 6. Voice Practice Evaluation (live Gemini + honest pronunciation notice + DB persistence)
    const voiceEvalRes = await fetch(`${BASE}/api/voice/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body: JSON.stringify({
        topicTitle: "My Morning Routine and Productivity Habits",
        category: "Daily Life",
        difficulty: "intermediate",
        rawTranscript: "Today I want to talk about my morning routine because waking up early helps me stay organized.",
        editedTranscript: "Today I want to talk about my morning routine because waking up early helps me stay organized.",
        durationSeconds: 20,
        recognitionSource: "manual_edit",
      }),
    });
    const voiceEval = await voiceEvalRes.json();
    assert.equal(voiceEvalRes.status, 201, `Voice eval failed (${voiceEvalRes.status}): ${JSON.stringify(voiceEval)}`);
    assert.equal(typeof voiceEval.feedback.overallScore, "number");
    assert.equal(voiceEval.pronunciation.available, false);

    const voiceHistory = await (
      await fetch(`${BASE}/api/voice/sessions`, { headers: { Cookie: cookie } })
    ).json();
    assert.equal(voiceHistory.sessions.length, 1);
    console.log("✓ Voice Practice live Gemini evaluation + persistence verified");

    // 7. Analytics reflects all live Gemini activity
    const analytics = await (await fetch(`${BASE}/api/analytics`, { headers: { Cookie: cookie } })).json();
    assert.equal(analytics.summary.totalSpeakingSessions, 1);
    assert.equal(analytics.summary.totalGrammarChecks, 1);
    assert.equal(analytics.summary.totalSpeeches, 1);
    assert.equal(analytics.summary.vocabularyLearned, 1);
    assert.equal(analytics.summary.totalConversations, 1);
    console.log("✓ Analytics live Gemini aggregation verified");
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

runLiveGeminiQA().catch((err) => {
  console.error("Live Gemini QA failed:", err);
  process.exit(1);
});
