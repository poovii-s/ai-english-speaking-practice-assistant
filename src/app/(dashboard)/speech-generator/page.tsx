"use client";

import React, { useEffect, useState } from "react";
import {
  FileText,
  Sparkles,
  Copy,
  Check,
  RefreshCw,
  Bookmark,
  Trash2,
  Volume2,
  Square,
} from "lucide-react";
import { Alert, Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";

interface SpeechItem {
  id: string;
  topic: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  durationMinutes: number;
  tone: string;
  title: string;
  introduction: string;
  mainContent: string;
  conclusion: string;
  importantVocabulary: Array<{ word: string; meaning: string }>;
  usefulPhrases: string[];
  isSaved: boolean;
  createdAt?: string;
}

const TONES = [
  "Warm & Conversational",
  "Professional & Confident",
  "Inspiring & Persuasive",
  "Clear Academic",
  "Friendly Storytelling",
];

export default function SpeechGeneratorPage() {
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");
  const [durationMinutes, setDurationMinutes] = useState<number>(2.5);
  const [tone, setTone] = useState<string>(TONES[0]);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentSpeech, setCurrentSpeech] = useState<SpeechItem | null>(null);
  const [savedSpeeches, setSavedSpeeches] = useState<SpeechItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.0);

  useEffect(() => {
    loadSaved();
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const rate = d?.user?.settings?.preferredSpeechRate;
        if (typeof rate === "number" && rate >= 0.5 && rate <= 2.0) {
          setSpeechRate(rate);
        }
      })
      .catch(() => undefined);
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  async function loadSaved() {
    const res = await fetch("/api/speech");
    if (res.ok) {
      const json = await res.json();
      setSavedSpeeches(json.speeches || []);
    }
  }

  async function generateSpeech(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError(null);
    if (topic.trim().length < 3) {
      setError("Please enter a speech topic (at least 3 characters).");
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          difficulty,
          durationMinutes,
          tone,
          autoSave: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to generate speech.");
        return;
      }
      setCurrentSpeech(json.speech);
      await loadSaved();
    } catch {
      setError("Network error while generating speech.");
    } finally {
      setGenerating(false);
    }
  }

  function copySpeechText(speech: SpeechItem) {
    const fullText = `${speech.title}\n\n${speech.introduction}\n\n${speech.mainContent}\n\n${speech.conclusion}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function toggleListen(speech: SpeechItem) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = `${speech.title}. ${speech.introduction} ${speech.mainContent} ${speech.conclusion}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = speechRate;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  async function toggleSave(speech: SpeechItem) {
    const nextSaved = !speech.isSaved;
    const res = await fetch(`/api/speech/${speech.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isSaved: nextSaved }),
    });
    if (res.ok) {
      setCurrentSpeech({ ...speech, isSaved: nextSaved });
      await loadSaved();
    }
  }

  async function deleteSaved(id: string) {
    const res = await fetch(`/api/speech/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (currentSpeech?.id === id) setCurrentSpeech(null);
      await loadSaved();
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-xl font-bold text-[#172554]">AI Speech Generator</h2>
        <p className="mt-1 text-sm text-[#64748B]">
          Create natural 2–3 minute spoken English speeches tailored to your topic, proficiency level, and tone.
        </p>

        {error && (
          <Alert variant="error" className="mt-4">
            {error}
          </Alert>
        )}

        <form onSubmit={generateSpeech} className="mt-5 grid gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label htmlFor="speech-topic" className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Speech Topic
            </label>
            <input
              id="speech-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Why Teamwork Matters in Software Engineering"
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA] focus:ring-2 focus:ring-[#4338CA]/20"
            />
          </div>

          <div>
            <label htmlFor="speech-level" className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Difficulty Level
            </label>
            <select
              id="speech-level"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as "beginner" | "intermediate" | "advanced")
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label htmlFor="speech-duration" className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Duration
            </label>
            <select
              id="speech-duration"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
            >
              <option value={2}>~2 Minutes</option>
              <option value={2.5}>~2.5 Minutes</option>
              <option value={3}>~3 Minutes</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="speech-tone" className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Preferred Tone
            </label>
            <select
              id="speech-tone"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
            >
              {TONES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2 md:col-span-2">
            <Button type="submit" loading={generating} className="w-full sm:w-auto">
              <Sparkles className="h-4 w-4" />
              Generate Speech
            </Button>
            {currentSpeech && (
              <Button
                type="button"
                variant="outline"
                loading={generating}
                onClick={() => generateSpeech()}
              >
                <RefreshCw className="h-4 w-4" />
                Regenerate
              </Button>
            )}
          </div>
        </form>
      </Card>

      {currentSpeech && (
        <Card>
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="indigo">{currentSpeech.difficulty}</Badge>
                <Badge variant="cyan">{currentSpeech.durationMinutes} min</Badge>
                <Badge variant="violet">{currentSpeech.tone}</Badge>
              </div>
              <h3 className="mt-2 text-xl font-bold text-[#172554]">{currentSpeech.title}</h3>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => toggleListen(currentSpeech)}>
                {speaking ? <Square className="h-4 w-4 text-[#DC2626]" /> : <Volume2 className="h-4 w-4" />}
                {speaking ? "Stop Audio" : "Listen"}
              </Button>
              <Button type="button" variant="outline" onClick={() => copySpeechText(currentSpeech)}>
                {copied ? <Check className="h-4 w-4 text-[#16A34A]" /> : <Copy className="h-4 w-4" />}
                {copied ? "Copied" : "Copy"}
              </Button>
              <Button
                type="button"
                variant={currentSpeech.isSaved ? "secondary" : "outline"}
                onClick={() => toggleSave(currentSpeech)}
              >
                <Bookmark className="h-4 w-4" />
                {currentSpeech.isSaved ? "Saved" : "Save"}
              </Button>
            </div>
          </div>

          <div className="mt-5 space-y-5 text-sm leading-relaxed text-[#172554]">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#4338CA]">Introduction</h4>
              <p className="mt-1.5 whitespace-pre-line">{currentSpeech.introduction}</p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#4338CA]">Main Content</h4>
              <p className="mt-1.5 whitespace-pre-line">{currentSpeech.mainContent}</p>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#4338CA]">Conclusion</h4>
              <p className="mt-1.5 whitespace-pre-line">{currentSpeech.conclusion}</p>
            </div>
          </div>

          <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#7C3AED]">
                Important Vocabulary
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs">
                {currentSpeech.importantVocabulary.map((v, i) => (
                  <li key={i}>
                    <strong className="text-[#172554]">{v.word}</strong>:{" "}
                    <span className="text-[#64748B]">{v.meaning}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wide text-[#06B6D4]">
                Useful Spoken Phrases
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#172554]">
                {currentSpeech.usefulPhrases.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* Saved Speeches */}
      <Card>
        <h3 className="mb-4 text-base font-bold text-[#172554]">Saved Speeches</h3>
        {savedSpeeches.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No saved speeches yet"
            description="Generate your first speech above to build a reusable library of speaking scripts."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {savedSpeeches.map((sp) => (
              <div
                key={sp.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
              >
                <button
                  type="button"
                  onClick={() => setCurrentSpeech(sp)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-sm font-bold text-[#172554] hover:text-[#4338CA]">
                    {sp.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    {sp.difficulty} • {sp.durationMinutes} min • {sp.tone}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => deleteSaved(sp.id)}
                  aria-label={`Delete ${sp.title}`}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
