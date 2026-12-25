import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Mic,
  Sparkles,
  BookOpenCheck,
  MessageSquare,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { getAuthenticatedUser } from "@/lib/auth/session";

export default async function HomePage() {
  const user = await getAuthenticatedUser();
  if (user) {
    redirect("/dashboard");
  }

  const features = [
    {
      icon: Mic,
      title: "AI Voice Practice",
      desc: "Record spoken answers with live waveform capture, real speech recognition, and structured transcript feedback.",
    },
    {
      icon: BookOpenCheck,
      title: "Precision Grammar Checker",
      desc: "Detect grammar, spelling, punctuation, and phrasing issues with clear plain-English explanations.",
    },
    {
      icon: Sparkles,
      title: "Natural Speech Generator",
      desc: "Generate 2–3 minute speeches calibrated to your proficiency level, desired tone, and key vocabulary.",
    },
    {
      icon: MessageSquare,
      title: "Interactive AI Tutor",
      desc: "Roleplay job interviews, workplace updates, travel, and daily conversations without interrupting flow.",
    },
    {
      icon: BarChart3,
      title: "Real Progress Analytics",
      desc: "Track speaking minutes, quiz mastery, streaks, and grammar trends backed by PostgreSQL persistence.",
    },
    {
      icon: ShieldCheck,
      title: "Honest & Transparent AI",
      desc: "Strict schema-validated feedback with zero fabricated pronunciation scores or fake mock metrics.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#172554]">
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#7C3AED] text-white shadow-sm">
              <Mic className="h-5 w-5" />
            </div>
            <div className="flex items-center min-w-0">
              <span className="truncate text-sm font-bold tracking-tight text-[#172554] sm:text-base">
                AI English Speaking Practice Assistant
              </span>
              <span className="ml-2 hidden shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-[#4338CA] md:inline-block">
                EdTech Capstone
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-semibold text-[#172554] transition hover:bg-slate-100"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#3730A3]"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1 text-xs font-semibold text-[#4338CA]">
              <Sparkles className="h-3.5 w-3.5 text-[#7C3AED]" />
              AI-Powered English Speaking & Communication Coach
            </div>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-[#172554] sm:text-5xl">
              Speak English with Clarity, Confidence, and Real Feedback
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-[#64748B]">
              Designed for students, job seekers, and professionals. Practice real speaking topics,
              check grammar with simple explanations, build active vocabulary, and rehearse interviews
              with a patient AI tutor.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-[#3730A3] sm:w-auto"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#172554] shadow-xs transition hover:bg-slate-50 sm:w-auto"
              >
                Sign In to Continue
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> Beginner to Advanced Levels
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> Live Voice Transcription
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> Persistent Learning Analytics
              </span>
            </div>
          </div>

          <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-[#4338CA]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-base font-bold text-[#172554]">{feat.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B]">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
