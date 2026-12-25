import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { hashPassword, hashToken } from "@/lib/auth/password";
import { handleApiError } from "@/lib/api/helpers";

const ResetSchema = z.object({
  token: z.string().min(10, "Invalid reset token"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must include at least one letter")
    .regex(/[0-9]/, "Password must include at least one number"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, password } = ResetSchema.parse(body);
    const tokenHash = hashToken(token);

    const db = await getDb();
    const res = await db.query<{ id: string; user_id: string }>(
      `SELECT id, user_id
       FROM password_reset_tokens
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
       LIMIT 1`,
      [tokenHash]
    );

    if (res.rows.length === 0) {
      return NextResponse.json(
        { error: "This password reset link is invalid or has expired." },
        { status: 400 }
      );
    }

    const resetRow = res.rows[0];
    const passwordHash = await hashPassword(password);

    await db.transaction(async (tx) => {
      await tx.query("UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2", [
        passwordHash,
        resetRow.user_id,
      ]);
      await tx.query("UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1", [
        resetRow.id,
      ]);
      // Invalidate existing sessions on password reset
      await tx.query("DELETE FROM sessions WHERE user_id = $1", [resetRow.user_id]);
    });

    return NextResponse.json({ message: "Password updated successfully. You can now sign in." });
  } catch (err) {
    return handleApiError(err);
  }
}
