"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, Mic } from "lucide-react";
import { Alert, Button, Card } from "@/components/ui/Primitives";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to process password reset request.");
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
    <div className="flex min-h-screen flex-col justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2.5 text-center">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#7C3AED] text-white">
            <Mic className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold leading-tight text-[#172554]">
            AI English Speaking Practice Assistant
          </span>
        </Link>

        <Card>
          <h1 className="text-xl font-bold text-[#172554]">Recover your password</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Enter your account email and we will send a password reset link if email delivery is configured.
          </p>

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
              <label htmlFor="forgot-email" className="block text-sm font-semibold text-[#172554]">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-[#172554] outline-none focus:border-[#4338CA] focus:ring-2 focus:ring-[#4338CA]/20"
                />
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full">
              Send Reset Link
            </Button>
          </form>

          <Link
            href="/login"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Sign In
          </Link>
        </Card>
      </div>
    </div>
  );
}
