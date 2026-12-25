"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, Clock, Flame, BookA, Mic, Award, SpellCheck2 } from "lucide-react";
import { Alert, Badge, Card, EmptyState } from "@/components/ui/Primitives";
import {
  GrammarErrorTrendChart,
  WeeklyActivityChart,
  type ActivityBarDatum,
} from "@/components/charts/AnalyticsCharts";

interface AnalyticsPayload {
  summary: {
    totalSpeakingSessions: number;
    totalPracticeMinutes: number;
    vocabularyLearned: number;
    totalGrammarChecks: number;
    averageQuizScore: number | null;
    totalQuizzes: number;
    totalConversations: number;
    totalSpeeches: number;
    learningStreak: number;
  };
  weeklyActivity: ActivityBarDatum[];
  monthlyActivity: ActivityBarDatum[];
  grammarTrend: Array<{ attempt: number; errorCount: number; date: string }>;
  recentQuizzes: Array<{
    id: string;
    game_type: string;
    score_percentage: number;
    correct_answers: number;
    total_questions: number;
    created_at: string;
  }>;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/analytics")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Failed to load analytics");
        return json;
      })
      .then((json: AnalyticsPayload) => setData(json))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />;
  }

  if (error || !data) {
    return <Alert variant="error">{error || "Unable to load analytics."}</Alert>;
  }

  const s = data.summary;
  const hasAnyActivity =
    s.totalSpeakingSessions > 0 ||
    s.totalGrammarChecks > 0 ||
    s.vocabularyLearned > 0 ||
    s.totalQuizzes > 0 ||
    s.totalConversations > 0 ||
    s.totalSpeeches > 0;

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-xl font-bold text-[#172554]">Learning Performance Analytics</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Every metric below is computed directly from your persisted practice sessions, quizzes, vocabulary, and grammar checks.
        </p>
      </Card>

      {!hasAnyActivity && (
        <Alert variant="info" title="Fresh Learning Profile">
          You have not logged any practice activity yet. Complete a Voice Practice session, Grammar Check, or Practice Game to populate your charts.
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
            <span>Speaking</span>
            <Mic className="h-4 w-4 text-[#4338CA]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">{s.totalSpeakingSessions}</p>
          <p className="text-xs text-[#64748B]">Total sessions</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
            <span>Duration</span>
            <Clock className="h-4 w-4 text-[#06B6D4]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">{s.totalPracticeMinutes}m</p>
          <p className="text-xs text-[#64748B]">Practice minutes</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
            <span>Streak</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">{s.learningStreak}d</p>
          <p className="text-xs text-[#64748B]">Consecutive days</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
            <span>Vocabulary</span>
            <BookA className="h-4 w-4 text-[#7C3AED]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">{s.vocabularyLearned}</p>
          <p className="text-xs text-[#64748B]">Saved words</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
            <span>Grammar</span>
            <SpellCheck2 className="h-4 w-4 text-[#4338CA]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">{s.totalGrammarChecks}</p>
          <p className="text-xs text-[#64748B]">Checks logged</p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#64748B]">
            <span>Quizzes</span>
            <Award className="h-4 w-4 text-[#16A34A]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#172554]">
            {s.averageQuizScore !== null ? `${s.averageQuizScore}%` : "—"}
          </p>
          <p className="text-xs text-[#64748B]">{s.totalQuizzes} attempts</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="text-base font-bold text-[#172554]">Weekly Learning Activity</h3>
          <p className="mb-3 text-xs text-[#64748B]">Total completed activities per day (last 7 days)</p>
          <WeeklyActivityChart data={data.weeklyActivity} metric="activitiesCount" />
        </Card>

        <Card>
          <h3 className="text-base font-bold text-[#172554]">Grammar Issues Trend</h3>
          <p className="mb-3 text-xs text-[#64748B]">Number of issues detected across recent grammar checks</p>
          <GrammarErrorTrendChart data={data.grammarTrend} />
        </Card>
      </div>

      <Card>
        <h3 className="text-base font-bold text-[#172554]">30-Day Monthly Activity Progress</h3>
        <p className="mb-3 text-xs text-[#64748B]">Daily learning actions across the last 30 days</p>
        <WeeklyActivityChart data={data.monthlyActivity} metric="activitiesCount" height={180} />
      </Card>

      <Card>
        <h3 className="mb-4 text-base font-bold text-[#172554]">Recent Quiz Performance</h3>
        {data.recentQuizzes.length === 0 ? (
          <EmptyState
            icon={BarChart3}
            title="No quiz attempts recorded"
            description="Play any Practice Game to measure your vocabulary and grammar accuracy here."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.recentQuizzes.map((q) => (
              <div
                key={q.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5"
              >
                <div>
                  <p className="text-sm font-bold capitalize text-[#172554]">
                    {q.game_type.replaceAll("_", " ")}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {q.correct_answers} / {q.total_questions} correct
                  </p>
                </div>
                <Badge variant={q.score_percentage >= 70 ? "success" : "indigo"}>
                  {q.score_percentage}%
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
