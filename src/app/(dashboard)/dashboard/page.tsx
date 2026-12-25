"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Mic,
  SpellCheck2,
  FileText,
  MessageSquare,
  Flame,
  Clock,
  BookA,
  Award,
  ArrowRight,
  Target,
  Activity,
  Sparkles,
} from "lucide-react";
import { Alert, Badge, Card, EmptyState } from "@/components/ui/Primitives";
import { WeeklyActivityChart, type ActivityBarDatum } from "@/components/charts/AnalyticsCharts";

interface DashboardPayload {
  user: {
    name: string;
    proficiencyLevel: string;
    dailyGoalMinutes: number;
  };
  stats: {
    totalPracticeSessions: number;
    totalSpeakingMinutes: number;
    todaySpeakingMinutes: number;
    learningStreak: number;
    vocabularyWordsLearned: number;
    averagePerformance: number | null;
  };
  weeklyProgress: ActivityBarDatum[];
  recentActivities: Array<{
    id: string;
    type: "voice" | "grammar" | "quiz";
    title: string;
    subtitle: string;
    createdAt: string;
  }>;
  recommendedExercises: Array<{
    title: string;
    module: string;
    description: string;
    badge: string;
    href: string;
  }>;
  recommendationSource?: "ai" | "deterministic";
  recommendationFocusSummary?: string | null;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Failed to load dashboard");
        return json;
      })
      .then((json: DashboardPayload) => setData(json))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return <Alert variant="error">{error || "Unable to load dashboard."}</Alert>;
  }

  const goalPct = Math.min(
    100,
    Math.round((data.stats.todaySpeakingMinutes / Math.max(1, data.user.dailyGoalMinutes)) * 100)
  );

  const quickActions = [
    {
      label: "Start Voice Practice",
      href: "/voice-practice",
      icon: Mic,
      color: "bg-[#4338CA] text-white hover:bg-[#3730A3]",
    },
    {
      label: "Practice Grammar",
      href: "/grammar-checker",
      icon: SpellCheck2,
      color: "bg-[#7C3AED] text-white hover:bg-[#6D28D9]",
    },
    {
      label: "Generate Speech",
      href: "/speech-generator",
      icon: FileText,
      color: "bg-white text-[#172554] border border-slate-300 hover:bg-slate-50",
    },
    {
      label: "Start AI Conversation",
      href: "/conversation",
      icon: MessageSquare,
      color: "bg-white text-[#172554] border border-slate-300 hover:bg-slate-50",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome & Daily Goal Banner */}
      <Card className="border-indigo-200/70 bg-gradient-to-r from-[#4338CA] via-[#5B21B6] to-[#7C3AED] text-white">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-[#06B6D4]" />
              <span className="capitalize">{data.user.proficiencyLevel} English Track</span>
            </div>
            <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
              Welcome back, {data.user.name}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-indigo-100">
              Every spoken sentence builds fluency. Complete your daily speaking goal to keep your streak growing.
            </p>
          </div>

          <div className="w-full max-w-xs rounded-2xl bg-white/10 p-4 backdrop-blur-xs">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Target className="h-4 w-4 text-[#06B6D4]" /> Daily Speaking Goal
              </span>
              <span>
                {data.stats.todaySpeakingMinutes} / {data.user.dailyGoalMinutes} min
              </span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full rounded-full bg-[#06B6D4] transition-all duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-indigo-100">
              {goalPct >= 100
                ? "Daily goal completed!"
                : `${goalPct}% of today's speaking target`}
            </p>
          </div>
        </div>
      </Card>

      {/* Quick Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className={`flex items-center justify-between rounded-2xl px-4 py-3.5 text-sm font-semibold shadow-xs transition ${action.color}`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4.5 w-4.5" />
                {action.label}
              </span>
              <ArrowRight className="h-4 w-4 opacity-75" />
            </Link>
          );
        })}
      </div>

      {/* KPI Cards (100% real user data) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Sessions
            </span>
            <Mic className="h-4.5 w-4.5 text-[#4338CA]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">
            {data.stats.totalPracticeSessions}
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">Voice practices</p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Speaking Time
            </span>
            <Clock className="h-4.5 w-4.5 text-[#06B6D4]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">
            {data.stats.totalSpeakingMinutes}m
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">Total minutes</p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Streak
            </span>
            <Flame className="h-4.5 w-4.5 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">
            {data.stats.learningStreak} {data.stats.learningStreak === 1 ? "day" : "days"}
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">Active learning streak</p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Vocabulary
            </span>
            <BookA className="h-4.5 w-4.5 text-[#7C3AED]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">
            {data.stats.vocabularyWordsLearned}
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">Saved words</p>
        </Card>

        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              Avg Score
            </span>
            <Award className="h-4.5 w-4.5 text-[#16A34A]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">
            {data.stats.averagePerformance !== null ? `${data.stats.averagePerformance}%` : "—"}
          </p>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {data.stats.averagePerformance !== null ? "Across evaluations & quizzes" : "No scored items yet"}
          </p>
        </Card>
      </div>

      {/* Charts + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#172554]">Weekly Speaking Progress</h3>
              <p className="text-xs text-[#64748B]">Minutes practiced per day over the last 7 days</p>
            </div>
            <Link
              href="/analytics"
              className="text-xs font-semibold text-[#4338CA] hover:underline"
            >
              Full Analytics
            </Link>
          </div>
          <WeeklyActivityChart data={data.weeklyProgress} metric="speakingMinutes" />
        </Card>

        <Card>
          <h3 className="text-base font-bold text-[#172554]">Recent Activities</h3>
          <p className="mb-4 text-xs text-[#64748B]">Your latest stored sessions</p>
          {data.recentActivities.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No activity yet"
              description="Start a voice session, check grammar, or complete a quiz to see your real progress here."
            />
          ) : (
            <ul className="space-y-3">
              {data.recentActivities.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#172554]">{item.title}</p>
                    <p className="text-xs text-[#64748B] capitalize">{item.subtitle}</p>
                  </div>
                  <Badge variant={item.type === "voice" ? "indigo" : item.type === "grammar" ? "violet" : "cyan"}>
                    {item.type}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Recommended Exercises */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#172554]">Recommended Next Exercises</h3>
              <Badge variant={data.recommendationSource === "ai" ? "violet" : "slate"}>
                {data.recommendationSource === "ai" ? "AI Personalized" : "Level-Matched"}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {data.recommendationFocusSummary ||
                `Matched to your ${data.user.proficiencyLevel} level and recent activity`}
            </p>
          </div>
          <Link href="/topics" className="text-xs font-semibold text-[#4338CA] hover:underline">
            Browse All Topics
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {data.recommendedExercises.map((ex) => (
            <Link
              key={ex.title}
              href={ex.href}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 p-4 transition hover:border-[#4338CA] hover:bg-indigo-50/30"
            >
              <div>
                <Badge variant="indigo">{ex.badge}</Badge>
                <h4 className="mt-3 text-sm font-bold text-[#172554] group-hover:text-[#4338CA]">
                  {ex.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">{ex.description}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#4338CA]">
                Start Exercise <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
