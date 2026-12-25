"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { SpellCheck2, Copy, Check, ArrowRight, History, Sparkles } from "lucide-react";
import { Alert, Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import type { GrammarCheckResponse } from "@/lib/ai/schemas";

interface GrammarHistoryItem {
  id: string;
  originalText: string;
  correctedText: string;
  errorCount: number;
  analysis: GrammarCheckResponse;
  createdAt: string;
}

function renderHighlightedSegments(
  text: string,
  segments: string[],
  highlightClass: string
): React.ReactNode {
  if (!segments.length) return text;
  const escaped = segments
    .filter(Boolean)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return text;

  const regex = new RegExp(`(${escaped.join("|")})`, "g");
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    segments.includes(part) ? (
      <mark key={idx} className={`rounded px-1 py-0.5 font-semibold ${highlightClass}`}>
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export default function GrammarCheckerPage() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GrammarCheckResponse | null>(null);
  const [history, setHistory] = useState<GrammarHistoryItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [showExplanations, setShowExplanations] = useState(true);

  useEffect(() => {
    loadHistory();
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.user?.settings?.showGrammarExplanations === "boolean") {
          setShowExplanations(d.user.settings.showGrammarExplanations);
        }
      })
      .catch(() => undefined);
  }, []);

  async function loadHistory() {
    const res = await fetch("/api/grammar");
    if (res.ok) {
      const json = await res.json();
      setHistory(json.history || []);
    }
  }

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (text.trim().length < 3) {
      setError("Please enter at least 3 characters to check grammar.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/grammar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Grammar check failed.");
        return;
      }
      setResult(json.result);
      await loadHistory();
    } catch {
      setError("Network error while checking grammar.");
    } finally {
      setLoading(false);
    }
  }

  function copyCorrected() {
    if (!result) return;
    navigator.clipboard.writeText(result.correctedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-xl font-bold text-[#172554]">AI Grammar & Writing Checker</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Paste or type English sentences and paragraphs. Mistakes are corrected without changing your original meaning.
        </p>

        {error && (
          <Alert variant="error" className="mt-4">
            {error}
          </Alert>
        )}

        <form onSubmit={handleCheck} className="mt-4 space-y-3">
          <label htmlFor="grammar-input" className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
            Your English Text
          </label>
          <textarea
            id="grammar-input"
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Example: Yesterday I go to the office for submit my internship report, however my laptop was not working good."
            className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-[#172554] outline-none focus:border-[#4338CA] focus:ring-2 focus:ring-[#4338CA]/20"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#64748B]">{text.length} / 5,000 characters</span>
            <Button type="submit" loading={loading}>
              <Sparkles className="h-4 w-4" />
              Analyze & Correct Grammar
            </Button>
          </div>
        </form>
      </Card>

      {result && (
        <div className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <Card>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-[#DC2626]">
                  Original Text (Issues Highlighted)
                </span>
                <Badge variant={result.errors.length === 0 ? "success" : "error"}>
                  {result.errors.length} {result.errors.length === 1 ? "issue" : "issues"}
                </Badge>
              </div>
              <p className="text-sm leading-relaxed text-[#172554]">
                {renderHighlightedSegments(
                  result.originalText,
                  result.errors.map((e) => e.incorrectSegment),
                  "bg-red-100 text-[#DC2626]"
                )}
              </p>
            </Card>

            <Card>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-[#16A34A]">
                  Corrected Text
                </span>
                <Button type="button" variant="outline" className="px-3 py-1 text-xs" onClick={copyCorrected}>
                  {copied ? <Check className="h-3.5 w-3.5 text-[#16A34A]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <p className="text-sm leading-relaxed text-[#172554]">
                {renderHighlightedSegments(
                  result.correctedText,
                  result.errors.map((e) => e.correctedSegment),
                  "bg-green-100 text-[#16A34A]"
                )}
              </p>
            </Card>
          </div>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#172554]">
                {showExplanations ? "Error Explanations" : "Detected Corrections"}
              </h3>
              {!showExplanations && (
                <Link href="/profile" className="text-xs font-semibold text-[#4338CA] hover:underline">
                  Detailed explanations hidden in Profile Settings
                </Link>
              )}
            </div>
            {result.errors.length === 0 ? (
              <p className="mt-2 text-sm text-[#16A34A]">
                Great work! No grammar, spelling, or punctuation errors were found.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {result.errors.map((errItem, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="violet">{errItem.category.replaceAll("_", " ")}</Badge>
                      <span className="font-semibold text-[#DC2626] line-through">
                        {errItem.incorrectSegment}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-semibold text-[#16A34A]">{errItem.correctedSegment}</span>
                    </div>
                    {showExplanations && (
                      <p className="mt-1.5 text-xs text-[#64748B]">{errItem.explanation}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className={`mt-5 grid gap-4 border-t border-slate-100 pt-5 ${showExplanations ? "md:grid-cols-2" : ""}`}>
              <div className="rounded-xl bg-indigo-50/60 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wide text-[#4338CA]">
                  Polished / Improved Version
                </h4>
                <p className="mt-1.5 text-sm font-medium text-[#172554]">{result.improvedSentence}</p>
                {result.naturalAlternatives.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-bold text-[#7C3AED]">Natural Alternatives</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-[#64748B]">
                      {result.naturalAlternatives.map((alt, i) => (
                        <li key={i}>{alt}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {showExplanations && (
                <div className="rounded-xl bg-slate-50 p-4">
                  <h4 className="text-xs font-bold uppercase tracking-wide text-[#06B6D4]">
                    Learning Suggestions
                  </h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#172554]">
                    {result.learningSuggestions.map((tip, i) => (
                      <li key={i}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      <Card>
        <div className="mb-3 flex items-center gap-2">
          <History className="h-4.5 w-4.5 text-[#4338CA]" />
          <h3 className="text-base font-bold text-[#172554]">Recent Grammar Checks</h3>
        </div>
        {history.length === 0 ? (
          <EmptyState
            icon={SpellCheck2}
            title="No grammar checks yet"
            description="Your checked sentences and explanations will be saved here for review."
          />
        ) : (
          <div className="space-y-2.5">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setResult(item.analysis)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-[#4338CA]"
              >
                <p className="truncate text-sm font-medium text-[#172554]">{item.originalText}</p>
                <Badge variant={item.errorCount === 0 ? "success" : "indigo"}>
                  {item.errorCount} {item.errorCount === 1 ? "issue" : "issues"}
                </Badge>
              </button>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
