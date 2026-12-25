import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { generateSecureToken, hashToken } from "@/lib/auth/password";
import { isEmailConfigured, sendPasswordResetEmail } from "@/lib/auth/email";
import { checkRateLimit } from "@/lib/auth/rateLimit";
import { getClientIp, handleApiError } from "@/lib/api/helpers";

const ForgotSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`forgot:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many password reset requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const { email } = ForgotSchema.parse(body);
    const emailNormalized = email.toLowerCase();

    if (!isEmailConfigured()) {
      return NextResponse.json(
        {
          error:
            "Password recovery email delivery is not configured (SMTP_HOST/SMTP_USER/SMTP_PASS missing). If you are signed in, you can change your password in Profile & Settings.",
          code: "SMTP_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const db = await getDb();
    const userRes = await db.query<{ id: string }>(
      "SELECT id FROM users WHERE email = $1 LIMIT 1",
      [emailNormalized]
    );

    if (userRes.rows.length > 0) {
      const userId = userRes.rows[0].id;
      const rawToken = generateSecureToken(32);
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await db.query(
        `INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at)
         VALUES ($1, $2, $3, $4)`,
        [crypto.randomUUID(), userId, tokenHash, expiresAt.toISOString()]
      );

      const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
      const resetUrl = `${appUrl}/reset-password?token=${rawToken}`;
      await sendPasswordResetEmail(emailNormalized, resetUrl);
    }

    // Generic response prevents email enumeration
    return NextResponse.json({
      message: "If an account exists for that email, a password reset link has been sent.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
