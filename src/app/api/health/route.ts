import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isAIConfigured } from "@/lib/ai/provider";
import { getPronunciationCapability } from "@/lib/speech/pronunciation";
import { isEmailConfigured } from "@/lib/auth/email";

export async function GET() {
  let dbHealthy = false;
  let dbDriver = "unknown";
  try {
    const db = await getDb();
    await db.query("SELECT 1");
    dbHealthy = true;
    dbDriver = db.driver;
  } catch {
    dbHealthy = false;
  }

  const googleOAuthConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );

  const pronunciation = getPronunciationCapability();

  return NextResponse.json({
    status: dbHealthy ? "ok" : "degraded",
    services: {
      database: { connected: dbHealthy, driver: dbDriver },
      ai: { configured: isAIConfigured(), provider: process.env.AI_PROVIDER || "gemini" },
      googleOAuth: { configured: googleOAuthConfigured },
      smtpEmail: { configured: isEmailConfigured() },
      acousticPronunciation: pronunciation,
    },
  });
}
