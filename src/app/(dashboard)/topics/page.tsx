"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Compass, Mic, BookOpen } from "lucide-react";
import { Alert, Badge, Button, Card } from "@/components/ui/Primitives";
import type { DailyTopic } from "@/data/dailyTopics";

export default function TopicsPage() {
  const [topics, setTopics] = useState<DailyTopic[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/topics")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Failed to load topics");
        return json;
      })
      .then((json) => {
        setTopics(json.topics || []);
        setCategories(json.categories || []);
        setCompletedIds(json.completedTopicIds || []);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      if (selectedCategory !== "All" && t.category !== selectedCategory) return false;
      if (selectedDifficulty !== "all" && t.difficulty !== selectedDifficulty) return false;
      return true;
    });
  }, [topics, selectedCategory, selectedDifficulty]);

  async function markCompleted(topic: DailyTopic) {
    setMarkingId(topic.id);
    setStatusMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId: topic.id,
          durationSeconds: topic.estimatedMinutes * 60,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not mark topic completed");
      setCompletedIds((prev) => (prev.includes(topic.id) ? prev : [...prev, topic.id]));
      setStatusMsg(`Saved "${topic.title}" to your practice history.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save topic completion.");
    } finally {
      setMarkingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#172554]">Daily English Speaking Topics</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Choose from 10 real-world categories with guided talking points, vocabulary, and speaking instructions.
            </p>
          </div>
          <Badge variant="indigo">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {completedIds.length} / {topics.length} Completed
          </Badge>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {["All", ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? "bg-[#4338CA] text-white"
                    : "bg-slate-100 text-[#64748B] hover:bg-slate-200 hover:text-[#172554]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by difficulty"
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#172554] outline-none focus:border-[#4338CA]"
          >
            <option value="all">All Levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </Card>

      {statusMsg && <Alert variant="success">{statusMsg}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : filteredTopics.length === 0 ? (
        <Card>
          <div className="flex flex-col items-center py-8 text-center">
            <Compass className="h-8 w-8 text-[#4338CA]" />
            <p className="mt-2 font-semibold text-[#172554]">No topics match this filter</p>
            <p className="mt-1 text-sm text-[#64748B]">Try selecting &quot;All&quot; categories or levels.</p>
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredTopics.map((topic) => {
            const completed = completedIds.includes(topic.id);
            return (
              <Card key={topic.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="indigo">{topic.category}</Badge>
                      <Badge
                        variant={
                          topic.difficulty === "beginner"
                            ? "success"
                            : topic.difficulty === "intermediate"
                            ? "cyan"
                            : "violet"
                        }
                      >
                        {topic.difficulty}
                      </Badge>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B]">
                      <Clock className="h-3.5 w-3.5" /> {topic.estimatedMinutes} min
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-[#172554]">{topic.title}</h3>
                  <p className="mt-1.5 text-sm text-[#64748B]">{topic.description}</p>

                  <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-3.5">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-[#4338CA]">
                        Suggested Speaking Points
                      </p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#172554]">
                        {topic.suggestedPoints.map((pt) => (
                          <li key={pt}>{pt}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-[#7C3AED]">
                        Useful Vocabulary
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {topic.usefulVocabulary.map((v) => (
                          <span
                            key={v.word}
                            title={v.meaning}
                            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-[#172554]"
                          >
                            <strong>{v.word}</strong>: {v.meaning}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-start gap-2 text-xs text-[#64748B]">
                      <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#06B6D4]" />
                      <span>{topic.speakingInstructions}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5 pt-2">
                  <Link
                    href={`/voice-practice?topic=${encodeURIComponent(topic.id)}`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3730A3]"
                  >
                    <Mic className="h-4 w-4" />
                    Start Practicing
                  </Link>
                  <Button
                    type="button"
                    variant={completed ? "outline" : "secondary"}
                    loading={markingId === topic.id}
                    onClick={() => markCompleted(topic)}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {completed ? "Completed Again" : "Mark Complete"}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
