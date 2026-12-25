"use client";

import React, { useEffect, useState } from "react";
import { Gamepad2, Award, CheckCircle2, XCircle, RotateCcw, ArrowRight } from "lucide-react";
import { Alert, Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import type { GameMetadata, GameType } from "@/data/practiceGamesBank";

interface PublicQuestion {
  id: string;
  gameType: GameType;
  difficulty: string;
  prompt: string;
  options: string[];
}

interface GameAttemptHistory {
  id: string;
  gameType: string;
  difficulty: string;
  totalQuestions: number;
  correctAnswers: number;
  scorePercentage: number;
  createdAt: string;
}

interface SubmissionSummary {
  attemptId: string;
  totalQuestions: number;
  correctAnswers: number;
  scorePercentage: number;
  results: Array<{
    questionId: string;
    prompt: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export default function PracticeGamesPage() {
  const [games, setGames] = useState<GameMetadata[]>([]);
  const [selectedGame, setSelectedGame] = useState<GameType>("vocabulary_quiz");
  const [difficulty, setDifficulty] = useState<"all" | "beginner" | "intermediate" | "advanced">("all");
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<SubmissionSummary | null>(null);
  const [history, setHistory] = useState<GameAttemptHistory[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number>(Date.now());

  useEffect(() => {
    loadGameData(selectedGame, difficulty);
  }, [selectedGame, difficulty]);

  async function loadGameData(gameType: GameType, diff: string) {
    setError(null);
    setSummary(null);
    setAnswers({});
    setStartedAt(Date.now());

    const res = await fetch(
      `/api/games?gameType=${encodeURIComponent(gameType)}&difficulty=${encodeURIComponent(diff)}`
    );
    if (res.ok) {
      const json = await res.json();
      setGames(json.games || []);
      setQuestions(json.questions || []);
      setHistory(json.history || []);
    }
  }

  const activeMeta = games.find((g) => g.id === selectedGame);

  async function handleSubmit() {
    setError(null);
    const answerList = questions
      .filter((q) => typeof answers[q.id] === "number")
      .map((q) => ({ questionId: q.id, selectedIndex: answers[q.id] }));

    if (answerList.length < questions.length) {
      setError("Please answer all questions before submitting your quiz.");
      return;
    }

    setSubmitting(true);
    try {
      const durationSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameType: selectedGame,
          difficulty,
          durationSeconds,
          answers: answerList,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to score quiz.");
        return;
      }
      setSummary(json);
      // Refresh attempt history
      const histRes = await fetch(`/api/games?gameType=${encodeURIComponent(selectedGame)}`);
      if (histRes.ok) {
        const histJson = await histRes.json();
        setHistory(histJson.history || []);
      }
    } catch {
      setError("Network error while submitting quiz.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#172554]">Interactive Practice Games</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Sharpen vocabulary, grammar accuracy, and sentence correction with verified scoring.
            </p>
          </div>
          <select
            aria-label="Filter game difficulty"
            value={difficulty}
            onChange={(e) =>
              setDifficulty(e.target.value as "all" | "beginner" | "intermediate" | "advanced")
            }
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#172554] outline-none focus:border-[#4338CA]"
          >
            <option value="all">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {games.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setSelectedGame(g.id)}
              className={`rounded-xl border p-3.5 text-left transition ${
                selectedGame === g.id
                  ? "border-[#4338CA] bg-indigo-50/70"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <p className="text-sm font-bold text-[#172554]">{g.title}</p>
              <p className="mt-1 text-xs text-[#64748B] line-clamp-2">{g.description}</p>
            </button>
          ))}
        </div>
      </Card>

      {activeMeta && (
        <Alert variant="info" title={`${activeMeta.title} — Instructions`}>
          {activeMeta.instructions}
        </Alert>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {summary ? (
        <Card>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <Badge variant={summary.scorePercentage >= 70 ? "success" : "indigo"}>
                Performance Summary
              </Badge>
              <h3 className="mt-2 text-2xl font-bold text-[#172554]">
                You scored {summary.correctAnswers} / {summary.totalQuestions} ({summary.scorePercentage}%)
              </h3>
              <p className="mt-1 text-sm text-[#64748B]">
                Your attempt has been saved to your analytics and learning streak.
              </p>
            </div>
            <Button type="button" onClick={() => loadGameData(selectedGame, difficulty)}>
              <RotateCcw className="h-4 w-4" />
              Play Again
            </Button>
          </div>

          <div className="mt-5 space-y-3">
            {summary.results.map((r, idx) => (
              <div
                key={r.questionId}
                className={`rounded-xl border p-4 ${
                  r.isCorrect ? "border-green-200 bg-green-50/40" : "border-red-200 bg-red-50/40"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {r.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC2626]" />
                  )}
                  <div>
                    <p className="text-sm font-bold text-[#172554]">
                      Q{idx + 1}. {r.prompt}
                    </p>
                    <p className="mt-1 text-xs text-[#64748B]">{r.explanation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <Card>
          <div className="space-y-6">
            {questions.map((q, idx) => (
              <div key={q.id} className="border-b border-slate-100 pb-5 last:border-b-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#4338CA]">
                    Question {idx + 1} of {questions.length}
                  </span>
                  <Badge variant="slate">{q.difficulty}</Badge>
                </div>
                <p className="mt-2 text-base font-semibold text-[#172554]">{q.prompt}</p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[q.id] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                          selected
                            ? "border-[#4338CA] bg-indigo-50 text-[#4338CA] font-semibold"
                            : "border-slate-200 bg-white text-[#172554] hover:border-slate-300"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {questions.length > 0 && (
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-semibold text-[#64748B]">
                  {Object.keys(answers).length} / {questions.length} answered
                </span>
                <Button type="button" loading={submitting} onClick={handleSubmit}>
                  Submit Quiz
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      <Card>
        <div className="mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-[#4338CA]" />
          <h3 className="text-base font-bold text-[#172554]">Completed Game History</h3>
        </div>
        {history.length === 0 ? (
          <EmptyState
            icon={Gamepad2}
            title="No completed games yet"
            description="Complete any quiz above to record your score and track accuracy over time."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5"
              >
                <div>
                  <p className="text-sm font-bold capitalize text-[#172554]">
                    {item.gameType.replaceAll("_", " ")}
                  </p>
                  <p className="text-xs text-[#64748B]">
                    {item.correctAnswers}/{item.totalQuestions} correct • {item.difficulty}
                  </p>
                </div>
                <Badge variant={item.scorePercentage >= 70 ? "success" : "indigo"}>
                  {item.scorePercentage}%
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
