"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock, Mic } from "lucide-react";
import { Alert, Button, Card } from "@/components/ui/Primitives";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to reset password.");
        return;
      }
      setMessage(data.message);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <h1 className="text-xl font-bold text-[#172554]">Set a new password</h1>
      {!token && (
        <Alert variant="error" className="mt-4">
          Missing password reset token. Please open the full link sent to your email.
        </Alert>
      )}
      {error && (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      )}
      {message && (
        <Alert variant="success" className="mt-4">
          {message}
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="new-password" className="block text-sm font-semibold text-[#172554]">
            New Password
          </label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
            <input
              id="new-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters (letters + numbers)"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-[#172554] outline-none focus:border-[#4338CA] focus:ring-2 focus:ring-[#4338CA]/20"
            />
          </div>
        </div>
        <Button type="submit" loading={loading} disabled={!token} className="w-full">
          Update Password
        </Button>
      </form>

      <div className="mt-5 text-center">
        <Link href="/login" className="text-sm font-semibold text-[#4338CA] hover:underline">
          Return to Sign In
        </Link>
      </div>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2.5 text-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#7C3AED] text-white">
            <Mic className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold leading-tight text-[#172554]">
            AI English Speaking Practice Assistant
          </span>
        </div>
        <Suspense fallback={<Card>Loading reset form...</Card>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
