import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSession, setSessionCookie } from "@/lib/auth/session";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/login?error=google_not_configured`);
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get("google_oauth_state")?.value;
  cookieStore.delete("google_oauth_state");

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${appUrl}/login?error=invalid_oauth_state`);
  }

  try {
    const redirectUri = `${appUrl}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${appUrl}/login?error=google_token_exchange_failed`);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(`${appUrl}/login?error=google_missing_token`);
    }

    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!profileRes.ok) {
      return NextResponse.redirect(`${appUrl}/login?error=google_userinfo_failed`);
    }

    const profile = (await profileRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!profile.email || !profile.sub) {
      return NextResponse.redirect(`${appUrl}/login?error=google_incomplete_profile`);
    }

    const emailNormalized = profile.email.toLowerCase();
    const db = await getDb();

    const existing = await db.query<{ id: string }>(
      "SELECT id FROM users WHERE google_id = $1 OR email = $2 LIMIT 1",
      [profile.sub, emailNormalized]
    );

    let userId: string;
    if (existing.rows.length > 0) {
      userId = existing.rows[0].id;
      await db.query(
        "UPDATE users SET google_id = COALESCE(google_id, $1), avatar_url = COALESCE(avatar_url, $2), updated_at = NOW() WHERE id = $3",
        [profile.sub, profile.picture || null, userId]
      );
    } else {
      userId = crypto.randomUUID();
      await db.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO users (id, email, google_id, name, avatar_url)
           VALUES ($1, $2, $3, $4, $5)`,
          [userId, emailNormalized, profile.sub, profile.name || emailNormalized.split("@")[0], profile.picture || null]
        );
        await tx.query(
          `INSERT INTO user_profiles (user_id, proficiency_level, preferred_difficulty, daily_practice_target_minutes)
           VALUES ($1, 'beginner', 'beginner', 15)`,
          [userId]
        );
        await tx.query(`INSERT INTO user_settings (user_id) VALUES ($1)`, [userId]);
      });
    }

    const { token, expiresAt } = await createSession(userId, db);
    await setSessionCookie(token, expiresAt);

    return NextResponse.redirect(`${appUrl}/dashboard`);
  } catch {
    return NextResponse.redirect(`${appUrl}/login?error=google_auth_error`);
  }
}
