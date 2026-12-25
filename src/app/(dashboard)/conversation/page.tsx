"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  Send,
  Plus,
  Trash2,
  Mic,
  Volume2,
  Sparkles,
} from "lucide-react";
import { Alert, Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import type { ConversationScenarioItem } from "@/data/conversationScenarios";

interface ConversationSessionSummary {
  id: string;
  scenario: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  title: string;
  updatedAt: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  languageFeedback: {
    gentleCorrection?: {
      originalPhrase: string;
      suggestedPhrase: string;
      reason: string;
    } | null;
    betterExpressions?: string[];
  } | null;
}

export default function ConversationPage() {
  const [scenarios, setScenarios] = useState<ConversationScenarioItem[]>([]);
  const [sessions, setSessions] = useState<ConversationSessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("self-introduction");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");

  const [inputText, setInputText] = useState("");
  const [sending, setSending] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceMode, setVoiceMode] = useState(false);
  const [listening, setListening] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.0);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active) return;
        const rate = d?.user?.settings?.preferredSpeechRate;
        if (typeof rate === "number" && rate >= 0.5 && rate <= 2.0) {
          setSpeechRate(rate);
        }
      })
      .catch(() => undefined);
    fetch("/api/conversation")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        setScenarios(json.scenarios || []);
        setSessions(json.sessions || []);
        if (json.sessions?.length > 0) {
          selectSession(json.sessions[0].id);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function loadOverview() {
    const res = await fetch("/api/conversation");
    if (res.ok) {
      const json = await res.json();
      setScenarios(json.scenarios || []);
      setSessions(json.sessions || []);
      if (json.sessions?.length > 0 && !activeSessionId) {
        selectSession(json.sessions[0].id);
      }
    }
  }

  async function selectSession(id: string) {
    setError(null);
    setActiveSessionId(id);
    const res = await fetch(`/api/conversation/${id}`);
    if (res.ok) {
      const json = await res.json();
      setMessages(json.messages || []);
    }
  }

  async function startNewConversation() {
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/conversation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioId: selectedScenarioId, difficulty }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to start conversation.");
        return;
      }
      setActiveSessionId(json.session.id);
      setMessages(json.messages || []);
      await loadOverview();
    } finally {
      setCreating(false);
    }
  }

  async function deleteConversation(id: string) {
    const res = await fetch(`/api/conversation/${id}`, { method: "DELETE" });
    if (res.ok) {
      if (activeSessionId === id) {
        setActiveSessionId(null);
        setMessages([]);
      }
      await loadOverview();
    }
  }

  async function sendMessage(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!activeSessionId || !inputText.trim()) return;

    setError(null);
    const outgoing = inputText.trim();
    setSending(true);
    try {
      const res = await fetch(`/api/conversation/${activeSessionId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: outgoing }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to get AI tutor reply.");
        return;
      }
      setInputText("");
      setMessages((prev) => [...prev, json.userMessage, json.assistantMessage]);

      if (voiceMode && typeof window !== "undefined" && window.speechSynthesis) {
        const utterance = new SpeechSynthesisUtterance(json.assistantMessage.content);
        utterance.lang = "en-US";
        utterance.rate = speechRate;
        window.speechSynthesis.speak(utterance);
      }
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  }

  function dictateMessage() {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setError("Voice dictation requires a browser supporting Web Speech API (Chrome or Edge).");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-US";
    setListening(true);
    rec.onresult = (ev) => {
      const spoken = ev.results[0]?.[0]?.transcript || "";
      setInputText((prev) => `${prev} ${spoken}`.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  function speakText(text: string) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = speechRate;
    window.speechSynthesis.speak(u);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* Left Column: New Scenario & History */}
      <div className="space-y-4">
        <Card>
          <h2 className="text-lg font-bold text-[#172554]">New Conversation</h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Practice realistic scenarios with a patient AI English tutor.
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="conv-scenario" className="block text-xs font-bold uppercase text-[#64748B]">
                Scenario
              </label>
              <select
                id="conv-scenario"
                value={selectedScenarioId}
                onChange={(e) => setSelectedScenarioId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="conv-difficulty" className="block text-xs font-bold uppercase text-[#64748B]">
                Difficulty
              </label>
              <select
                id="conv-difficulty"
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as "beginner" | "intermediate" | "advanced")
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <Button type="button" loading={creating} onClick={startNewConversation} className="w-full">
              <Plus className="h-4 w-4" />
              Start Conversation
            </Button>
          </div>
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-[#172554]">Conversation History</h3>
          {sessions.length === 0 ? (
            <p className="text-xs text-[#64748B]">No saved conversations yet.</p>
          ) : (
            <div className="space-y-2">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                    activeSessionId === s.id
                      ? "border-[#4338CA] bg-indigo-50/50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectSession(s.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-xs font-bold text-[#172554]">{s.scenario}</p>
                    <p className="text-[11px] capitalize text-[#64748B]">{s.difficulty}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteConversation(s.id)}
                    aria-label={`Delete ${s.title}`}
                    className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Right Column: Active Chat Workspace */}
      <Card className="flex min-h-[540px] flex-col justify-between lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[#4338CA]" />
            <h3 className="text-base font-bold text-[#172554]">
              {sessions.find((s) => s.id === activeSessionId)?.scenario || "Select or Start a Scenario"}
            </h3>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#64748B]">
            <input
              type="checkbox"
              checked={voiceMode}
              onChange={(e) => setVoiceMode(e.target.checked)}
              className="rounded border-slate-300 text-[#4338CA]"
            />
            Read Tutor Replies Aloud
          </label>
        </div>

        {error && (
          <Alert variant="error" className="my-3">
            {error}
          </Alert>
        )}

        <div className="my-4 flex-1 space-y-4 overflow-y-auto pr-1 max-h-[420px]">
          {!activeSessionId ? (
            <EmptyState
              icon={Sparkles}
              title="Ready to practice real conversations"
              description="Choose a scenario like Job Interview or Workplace Communication on the left and click Start Conversation."
            />
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#4338CA] text-white"
                      : "border border-slate-200 bg-slate-50 text-[#172554]"
                  }`}
                >
                  <p>{msg.content}</p>
                  {msg.role === "assistant" && (
                    <button
                      type="button"
                      onClick={() => speakText(msg.content)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#4338CA] hover:underline"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Listen
                    </button>
                  )}
                </div>

                {msg.languageFeedback && (
                  <div className="mt-2 max-w-[85%] rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3 text-xs">
                    {msg.languageFeedback.gentleCorrection && (
                      <div className="mb-1.5">
                        <Badge variant="violet">Gentle Suggestion</Badge>
                        <p className="mt-1 text-[#172554]">
                          <span className="line-through text-[#DC2626]">
                            {msg.languageFeedback.gentleCorrection.originalPhrase}
                          </span>{" "}
                          →{" "}
                          <strong className="text-[#16A34A]">
                            {msg.languageFeedback.gentleCorrection.suggestedPhrase}
                          </strong>
                        </p>
                        <p className="text-[#64748B]">{msg.languageFeedback.gentleCorrection.reason}</p>
                      </div>
                    )}
                    {msg.languageFeedback.betterExpressions &&
                      msg.languageFeedback.betterExpressions.length > 0 && (
                        <div>
                          <span className="font-semibold text-[#4338CA]">Useful Expressions: </span>
                          <span className="text-[#64748B]">
                            {msg.languageFeedback.betterExpressions.join(" • ")}
                          </span>
                        </div>
                      )}
                  </div>
                )}
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-slate-100 pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={dictateMessage}
            disabled={!activeSessionId || listening}
            title="Speak your reply using microphone"
          >
            <Mic className={`h-4 w-4 ${listening ? "text-[#DC2626] animate-pulse" : ""}`} />
          </Button>
          <input
            type="text"
            disabled={!activeSessionId || sending}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              activeSessionId
                ? "Type your response or use the microphone..."
                : "Start a conversation first..."
            }
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
          />
          <Button type="submit" loading={sending} disabled={!activeSessionId || !inputText.trim()}>
            <Send className="h-4 w-4" />
            Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
