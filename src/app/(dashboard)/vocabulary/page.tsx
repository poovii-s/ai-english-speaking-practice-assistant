"use client";

import React, { useEffect, useMemo, useState } from "react";
import { BookA, BookmarkPlus, Trash2, Search, Sparkles, CheckCircle2, Award } from "lucide-react";
import { Alert, Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import type { DailyVocabularyItem } from "@/data/vocabularySeed";

interface SavedWordItem extends DailyVocabularyItem {
  id: string;
  isFavorite: boolean;
  masteryLevel: number;
}

export default function VocabularyBuilderPage() {
  const [dailyWords, setDailyWords] = useState<DailyVocabularyItem[]>([]);
  const [savedWords, setSavedWords] = useState<SavedWordItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [activeTab, setActiveTab] = useState<"explore" | "collection" | "quiz">("explore");

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{
    entry: DailyVocabularyItem & { usageTip?: string };
    relatedWords: DailyVocabularyItem[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Mini Vocabulary Quiz state over real vocabulary items
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);

  useEffect(() => {
    loadVocabulary();
  }, []);

  async function loadVocabulary() {
    const res = await fetch("/api/vocabulary");
    if (res.ok) {
      const json = await res.json();
      setDailyWords(json.dailyVocabulary || []);
      setSavedWords(json.savedWords || []);
    }
  }

  const savedWordSet = useMemo(
    () => new Set(savedWords.map((w) => w.word.toLowerCase())),
    [savedWords]
  );

  const filteredDaily = useMemo(() => {
    return dailyWords.filter((item) => {
      if (difficultyFilter !== "all" && item.difficulty !== difficultyFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.word.toLowerCase().includes(q) ||
          item.meaning.toLowerCase().includes(q) ||
          item.synonyms.some((s) => s.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [dailyWords, difficultyFilter, searchQuery]);

  async function handleAiLookup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    if (!searchQuery.trim()) {
      setError("Enter an English word or phrase to look up with AI.");
      return;
    }

    setAiLoading(true);
    try {
      const res = await fetch("/api/vocabulary/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Vocabulary lookup failed.");
        return;
      }
      setAiResult(json.result);
    } catch {
      setError("Network error during vocabulary lookup.");
    } finally {
      setAiLoading(false);
    }
  }

  async function saveWord(item: DailyVocabularyItem) {
    setError(null);
    setStatusMsg(null);
    const res = await fetch("/api/vocabulary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not save word.");
      return;
    }
    setStatusMsg(`Saved "${item.word}" to your personal vocabulary collection.`);
    await loadVocabulary();
  }

  async function removeWord(id: string, word: string) {
    const res = await fetch(`/api/vocabulary/${id}`, { method: "DELETE" });
    if (res.ok) {
      setStatusMsg(`Removed "${word}" from your collection.`);
      await loadVocabulary();
    }
  }

  async function markReviewed(item: SavedWordItem) {
    const nextLevel = Math.min(5, item.masteryLevel + 1);
    const res = await fetch(`/api/vocabulary/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ masteryLevel: nextLevel }),
    });
    if (res.ok) {
      await loadVocabulary();
    }
  }

  // Deterministic vocabulary quiz derived from saved + daily words
  const quizPool = useMemo(() => {
    const source = savedWords.length >= 4 ? savedWords : dailyWords;
    return source.slice(0, 6).map((target, idx, arr) => {
      const distractors = arr
        .filter((x) => x.word !== target.word)
        .slice(0, 3)
        .map((x) => x.meaning);
      const options = [target.meaning, ...distractors];
      // Deterministic rotation based on index
      const shift = idx % options.length;
      const rotated = [...options.slice(shift), ...options.slice(0, shift)];
      const correctIdx = rotated.indexOf(target.meaning);
      return { target, options: rotated, correctIdx };
    });
  }, [savedWords, dailyWords]);

  const currentQuizItem = quizPool[quizIndex];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#172554]">AI Vocabulary Builder</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Learn daily high-utility words, look up any English expression with AI, and build your review collection.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["explore", "collection", "quiz"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize transition ${
                  activeTab === tab
                    ? "bg-[#4338CA] text-white"
                    : "bg-slate-100 text-[#64748B] hover:bg-slate-200 hover:text-[#172554]"
                }`}
              >
                {tab === "collection"
                  ? `My Collection (${savedWords.length})`
                  : tab === "quiz"
                  ? "Vocabulary Quiz"
                  : "Daily & AI Search"}
              </button>
            ))}
          </div>
        </div>

        {activeTab === "explore" && (
          <form onSubmit={handleAiLookup} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search daily words or enter any word to look up with AI..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
              />
            </div>
            <select
              aria-label="Filter vocabulary difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
            >
              <option value="all">All Levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <Button type="submit" loading={aiLoading}>
              <Sparkles className="h-4 w-4" />
              AI Word Lookup
            </Button>
          </form>
        )}
      </Card>

      {error && <Alert variant="error">{error}</Alert>}
      {statusMsg && <Alert variant="success">{statusMsg}</Alert>}

      {activeTab === "explore" && (
        <>
          {aiResult && (
            <Card className="border-indigo-200 bg-indigo-50/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="violet">AI Lookup Result</Badge>
                  <Badge variant="indigo">{aiResult.entry.difficulty}</Badge>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={savedWordSet.has(aiResult.entry.word.toLowerCase())}
                  onClick={() => saveWord(aiResult.entry)}
                >
                  <BookmarkPlus className="h-4 w-4" />
                  {savedWordSet.has(aiResult.entry.word.toLowerCase()) ? "Saved" : "Save Word"}
                </Button>
              </div>
              <h3 className="mt-3 text-xl font-bold text-[#172554]">
                {aiResult.entry.word}{" "}
                <span className="text-sm font-normal text-[#64748B]">
                  ({aiResult.entry.partOfSpeech})
                </span>
              </h3>
              <p className="mt-1.5 text-sm font-medium text-[#172554]">{aiResult.entry.meaning}</p>
              <p className="mt-1 text-xs text-[#64748B]">{aiResult.entry.simpleExplanation}</p>
              <p className="mt-2 rounded-lg bg-white p-3 text-xs italic text-[#172554]">
                &quot;{aiResult.entry.exampleSentence}&quot;
              </p>
              {aiResult.entry.usageTip && (
                <p className="mt-2 text-xs text-[#4338CA]">Tip: {aiResult.entry.usageTip}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {aiResult.entry.synonyms.map((syn) => (
                  <Badge key={syn} variant="slate">
                    {syn}
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredDaily.map((item) => {
              const isSaved = savedWordSet.has(item.word.toLowerCase());
              return (
                <Card key={item.word} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <Badge
                        variant={
                          item.difficulty === "beginner"
                            ? "success"
                            : item.difficulty === "intermediate"
                            ? "cyan"
                            : "violet"
                        }
                      >
                        {item.difficulty}
                      </Badge>
                      <span className="text-xs text-[#64748B]">{item.partOfSpeech}</span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-[#172554]">{item.word}</h3>
                    <p className="mt-1 text-sm font-medium text-[#172554]">{item.meaning}</p>
                    <p className="mt-1 text-xs text-[#64748B]">{item.simpleExplanation}</p>
                    <p className="mt-2.5 rounded-lg bg-slate-50 p-2.5 text-xs italic text-[#172554]">
                      &quot;{item.exampleSentence}&quot;
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {item.synonyms.map((syn) => (
                        <Badge key={syn} variant="slate">
                          {syn}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 pt-2">
                    <Button
                      type="button"
                      variant={isSaved ? "outline" : "primary"}
                      disabled={isSaved}
                      onClick={() => saveWord(item)}
                      className="w-full"
                    >
                      {isSaved ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-[#16A34A]" /> In Collection
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-4 w-4" /> Save Favorite Word
                        </>
                      )}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {activeTab === "collection" && (
        <Card>
          <h3 className="mb-4 text-base font-bold text-[#172554]">Personal Vocabulary Collection</h3>
          {savedWords.length === 0 ? (
            <EmptyState
              icon={BookA}
              title="No saved words yet"
              description="Save words from Daily Vocabulary or AI Word Lookup to review and master them here."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {savedWords.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold text-[#172554]">{item.word}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="indigo">Mastery {item.masteryLevel}/5</Badge>
                        <button
                          type="button"
                          onClick={() => removeWord(item.id, item.word)}
                          aria-label={`Remove ${item.word}`}
                          className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1 text-sm text-[#172554]">{item.meaning}</p>
                    <p className="mt-1 text-xs italic text-[#64748B]">&quot;{item.exampleSentence}&quot;</p>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      className="px-3 py-1.5 text-xs"
                      disabled={item.masteryLevel >= 5}
                      onClick={() => markReviewed(item)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                      {item.masteryLevel >= 5 ? "Mastered" : "Mark Reviewed"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {activeTab === "quiz" && (
        <Card>
          {currentQuizItem ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Badge variant="indigo">
                  Question {quizIndex + 1} / {quizPool.length}
                </Badge>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-[#4338CA]">
                  <Award className="h-4 w-4" /> Score: {quizScore}
                </span>
              </div>
              <h3 className="text-lg font-bold text-[#172554]">
                What is the meaning of &quot;{currentQuizItem.target.word}&quot;?
              </h3>
              <div className="space-y-2.5">
                {currentQuizItem.options.map((opt, idx) => {
                  const answered = quizSelected !== null;
                  const isCorrect = idx === currentQuizItem.correctIdx;
                  const isPicked = idx === quizSelected;
                  let style = "border-slate-200 bg-white hover:border-[#4338CA]";
                  if (answered) {
                    if (isCorrect) style = "border-[#16A34A] bg-green-50 text-green-900";
                    else if (isPicked) style = "border-[#DC2626] bg-red-50 text-red-900";
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={answered}
                      onClick={() => {
                        setQuizSelected(idx);
                        if (idx === currentQuizItem.correctIdx) {
                          setQuizScore((s) => s + 1);
                        }
                      }}
                      className={`w-full rounded-xl border p-3.5 text-left text-sm font-medium transition ${style}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizSelected !== null && (
                <div className="flex items-center justify-between pt-2">
                  <p className="text-xs text-[#64748B]">
                    Example: &quot;{currentQuizItem.target.exampleSentence}&quot;
                  </p>
                  {quizIndex + 1 < quizPool.length ? (
                    <Button
                      type="button"
                      onClick={() => {
                        setQuizIndex((i) => i + 1);
                        setQuizSelected(null);
                      }}
                    >
                      Next Word
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={() => {
                        setQuizIndex(0);
                        setQuizSelected(null);
                        setQuizScore(0);
                      }}
                    >
                      Restart Quiz ({quizScore}/{quizPool.length})
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              icon={BookA}
              title="Vocabulary quiz ready once words load"
              description="Refresh or save words to practice meaning recall."
            />
          )}
        </Card>
      )}
    </div>
  );
}
