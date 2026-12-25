import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getAuthenticatedUser, type AuthenticatedUser } from "@/lib/auth/session";
import { AIError } from "@/lib/ai/provider";

export async function requireUser(): Promise<AuthenticatedUser | null> {
  return getAuthenticatedUser();
}

export function unauthorizedResponse() {
  return NextResponse.json(
    { error: "Authentication required. Please sign in to continue.", code: "UNAUTHORIZED" },
    { status: 401 }
  );
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "127.0.0.1";
  }
  return request.headers.get("x-real-ip") || "127.0.0.1";
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        error: "Invalid request data.",
        code: "VALIDATION_ERROR",
        details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
      { status: 400 }
    );
  }

  if (err instanceof AIError) {
    return NextResponse.json(
      {
        error: err.message,
        code: err.code,
      },
      { status: err.statusCode }
    );
  }

  console.error("[API Error]", err);
  return NextResponse.json(
    {
      error: "An unexpected server error occurred. Please try again.",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}
