import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { createSession, setSessionCookie } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/auth/rateLimit";
import { getClientIp, handleApiError } from "@/lib/api/helpers";

const LoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`login:${ip}`, 20, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many login attempts. Please wait a few minutes and try again." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await request.json();
    const input = LoginSchema.parse(body);
    const emailNormalized = input.email.toLowerCase();

    const db = await getDb();
    const res = await db.query<{
      id: string;
      email: string;
      name: string;
      password_hash: string | null;
    }>(
      "SELECT id, email, name, password_hash FROM users WHERE email = $1 LIMIT 1",
      [emailNormalized]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const user = res.rows[0];
    if (!user.password_hash) {
      return NextResponse.json(
        { error: "This account uses Google sign-in. Please continue with Google." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(input.password, user.password_hash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const { token, expiresAt } = await createSession(user.id, db);
    await setSessionCookie(token, expiresAt);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
