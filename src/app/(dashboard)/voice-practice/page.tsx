"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Mic,
  Square,
  RotateCcw,
  Send,
  Volume2,
  CheckCircle2,
  Clock,
  Sparkles,
  History,
  Info,
} from "lucide-react";
import { DAILY_TOPICS } from "@/data/dailyTopics";
import { Alert, Badge, Button, Card, EmptyState } from "@/components/ui/Primitives";
import { WaveformVisualizer } from "@/components/voice/WaveformVisualizer";
import type { SpeakingFeedbackResponse } from "@/lib/ai/schemas";

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SavedVoiceSession {
  id: string;
  topicTitle: string;
  category: string;
  difficulty: string;
  durationSeconds: number;
  overallScore: number | null;
  createdAt: string;
  transcript: string;
  feedback: SpeakingFeedbackResponse | null;
  pronunciation: {
    available: boolean;
    provider: string | null;
    limitationNotice: string;
  } | null;
}

type RecorderStatus =
  | "idle"
  | "requesting_mic"
  | "recording"
  | "transcribing"
  | "ready_to_review"
  | "evaluating"
  | "completed";

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function VoicePracticeInner() {
  const searchParams = useSearchParams();
  const initialTopicId = searchParams.get("topic") || DAILY_TOPICS[0].id;

  const [selectedTopicId, setSelectedTopicId] = useState<string>(initialTopicId);
  const [customTopicTitle, setCustomTopicTitle] = useState("");
  const [customDifficulty, setCustomDifficulty] = useState<"beginner" | "intermediate" | "advanced">("intermediate");

  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [rawTranscript, setRawTranscript] = useState("");
  const [editedTranscript, setEditedTranscript] = useState("");
  const [interimText, setInterimText] = useState("");
  const [recognitionSource, setRecognitionSource] = useState<"web_speech_api" | "gemini_audio" | "manual_edit">("web_speech_api");
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [webSpeechSupported, setWebSpeechSupported] = useState<boolean>(true);
  const [mediaSupported, setMediaSupported] = useState<boolean>(true);

  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<SpeakingFeedbackResponse | null>(null);
  const [pronunciationNotice, setPronunciationNotice] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedVoiceSession[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [voiceAutoSubmit, setVoiceAutoSubmit] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingStartRef = useRef<number>(0);
  const latestTranscriptRef = useRef<string>("");

  const activeTopic = useMemo(() => {
    if (selectedTopicId === "custom") return null;
    return DAILY_TOPICS.find((t) => t.id === selectedTopicId) || DAILY_TOPICS[0];
  }, [selectedTopicId]);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setWebSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    setMediaSupported(
      Boolean(
        typeof navigator !== "undefined" &&
          navigator.mediaDevices &&
          typeof navigator.mediaDevices.getUserMedia === "function" &&
          typeof window.MediaRecorder !== "undefined"
      )
    );

    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.user?.settings?.voiceAutoSubmit === "boolean") {
          setVoiceAutoSubmit(d.user.settings.voiceAutoSubmit);
        }
      })
      .catch(() => undefined);

    loadHistory();

    return () => {
      cleanupMedia();
    };
  }, []);

  async function loadHistory() {
    setLoadingHistory(true);
    try {
      const res = await fetch("/api/voice/sessions");
      if (res.ok) {
        const json = await res.json();
        setHistory(json.sessions || []);
      }
    } finally {
      setLoadingHistory(false);
    }
  }

  function cleanupMedia() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  }

  async function startRecording() {
    setError(null);
    setFeedback(null);
    setPronunciationNotice(null);

    if (!navigator?.mediaDevices?.getUserMedia) {
      setError(
        "Your browser does not support microphone audio capture. Use a modern browser (Chrome, Edge, Safari, or Firefox) over HTTPS or localhost."
      );
      return;
    }

    setStatus("requesting_mic");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const audioCtx = new AudioContext();
      audioContextRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      analyserRef.current = analyser;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setAudioBlob(blob);
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(URL.createObjectURL(blob));
      };

      recorder.start(250);

      // Start Web Speech API live recognition if supported
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
      };
      const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;

      let accumulatedFinal = "";
      if (RecognitionCtor) {
        const recognition = new RecognitionCtor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onresult = (event) => {
          let interim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const segment = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              accumulatedFinal = `${accumulatedFinal} ${segment}`.trim();
              latestTranscriptRef.current = accumulatedFinal;
              setRawTranscript(accumulatedFinal);
              setEditedTranscript(accumulatedFinal);
              setRecognitionSource("web_speech_api");
            } else {
              interim += segment;
            }
          }
          setInterimText(interim);
        };

        recognition.onerror = (ev) => {
          if (ev.error === "not-allowed") {
            setError("Speech recognition permission was denied by the browser.");
          } else if (ev.error === "no-speech") {
            // Non-fatal: user paused before speaking
          } else {
            setError(
              `Live speech recognition reported "${ev.error}". You can still record audio and use "Transcribe Audio via AI" or edit the transcript manually.`
            );
          }
        };

        recognition.start();
        recognitionRef.current = recognition;
      }

      latestTranscriptRef.current = "";
      setRawTranscript("");
      setEditedTranscript("");
      setInterimText("");
      setElapsedSeconds(0);
      recordingStartRef.current = Date.now();
      timerRef.current = setInterval(() => {
        setElapsedSeconds(Math.max(1, Math.floor((Date.now() - recordingStartRef.current) / 1000)));
      }, 500);
      setStatus("recording");
    } catch (err) {
      cleanupMedia();
      setStatus("idle");
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setError(
          "Microphone permission was denied. Please allow microphone access in your browser site settings and try again."
        );
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setError("No microphone device was detected. Connect a microphone and try again.");
      } else {
        setError(
          err instanceof Error
            ? `Unable to start recording: ${err.message}`
            : "Unable to access your microphone."
        );
      }
    }
  }

  function stopRecording() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const finalSecs = Math.max(
      1,
      Math.round((Date.now() - recordingStartRef.current) / 1000)
    );
    setElapsedSeconds(finalSecs);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setInterimText("");
    setStatus("ready_to_review");

    const captured = latestTranscriptRef.current.trim();
    if (voiceAutoSubmit && captured.length >= 5) {
      void submitEvaluation(captured, finalSecs);
    }
  }

  async function transcribeViaServer() {
    if (!audioBlob) {
      setError("No recorded audio is available to transcribe.");
      return;
    }
    setError(null);
    setStatus("transcribing");
    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.webm");
      const res = await fetch("/api/voice/transcribe", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Audio transcription failed.");
        setStatus("ready_to_review");
        return;
      }
      setRawTranscript(json.transcript);
      setEditedTranscript(json.transcript);
      setRecognitionSource("gemini_audio");
      setStatus("ready_to_review");
    } catch {
      setError("Network error while transcribing audio.");
      setStatus("ready_to_review");
    }
  }

  async function submitEvaluation(overrideTranscript?: string, overrideDuration?: number) {
    setError(null);
    const transcriptToSubmit = (overrideTranscript ?? editedTranscript).trim();
    if (transcriptToSubmit.length < 5) {
      setError("Please record speech or enter at least a few words in the transcript before submitting.");
      return;
    }

    const topicTitle =
      selectedTopicId === "custom"
        ? customTopicTitle.trim() || "Free Speaking Practice"
        : activeTopic?.title || "Speaking Practice";

    setStatus("evaluating");
    try {
      const res = await fetch("/api/voice/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId: activeTopic?.id,
          topicTitle,
          category: activeTopic?.category || "Custom",
          difficulty: activeTopic?.difficulty || customDifficulty,
          rawTranscript: rawTranscript || transcriptToSubmit,
          editedTranscript: transcriptToSubmit,
          durationSeconds: Math.max(1, overrideDuration ?? (elapsedSeconds || 10)),
          recognitionSource:
            rawTranscript && rawTranscript === transcriptToSubmit
              ? recognitionSource
              : rawTranscript
              ? recognitionSource
              : "manual_edit",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "AI evaluation failed. Please check your Gemini API configuration.");
        setStatus("ready_to_review");
        return;
      }

      setFeedback(json.feedback);
      setPronunciationNotice(json.pronunciation?.limitationNotice || null);
      setStatus("completed");
      await loadHistory();
    } catch {
      setError("Network error while evaluating your speaking session.");
      setStatus("ready_to_review");
    }
  }

  function resetPractice() {
    cleanupMedia();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setAudioBlob(null);
    setRawTranscript("");
    setEditedTranscript("");
    setInterimText("");
    setElapsedSeconds(0);
    setFeedback(null);
    setPronunciationNotice(null);
    setError(null);
    setStatus("idle");
  }

  const statusBadgeLabel: Record<RecorderStatus, { label: string; variant: "slate" | "cyan" | "error" | "indigo" | "success" }> = {
    idle: { label: "Ready to Record", variant: "slate" },
    requesting_mic: { label: "Requesting Microphone...", variant: "cyan" },
    recording: { label: "Recording Live", variant: "error" },
    transcribing: { label: "Transcribing Audio...", variant: "cyan" },
    ready_to_review: { label: "Review Transcript", variant: "indigo" },
    evaluating: { label: "Analyzing Transcript...", variant: "cyan" },
    completed: { label: "Evaluation Complete", variant: "success" },
  };

  return (
    <div className="space-y-6">
      {/* Topic Selection Card */}
      <Card>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-[#172554]">AI Voice Speaking Practice</h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Record your spoken answer, verify or refine the transcript, and receive structured AI coaching.
            </p>
          </div>
          <Badge variant={statusBadgeLabel[status].variant}>
            {statusBadgeLabel[status].label}
          </Badge>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="voice-topic" className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
              Select Speaking Topic
            </label>
            <select
              id="voice-topic"
              value={selectedTopicId}
              onChange={(e) => setSelectedTopicId(e.target.value)}
              disabled={status === "recording"}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-[#172554] outline-none focus:border-[#4338CA]"
            >
              {DAILY_TOPICS.map((topic) => (
                <option key={topic.id} value={topic.id}>
                  [{topic.difficulty.toUpperCase()}] {topic.title}
                </option>
              ))}
              <option value="custom">Custom Topic...</option>
            </select>
          </div>

          {selectedTopicId === "custom" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="custom-topic" className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Custom Topic Title
                </label>
                <input
                  id="custom-topic"
                  type="text"
                  value={customTopicTitle}
                  onChange={(e) => setCustomTopicTitle(e.target.value)}
                  placeholder="e.g., My Internship Project"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
                />
              </div>
              <div>
                <label htmlFor="custom-level" className="block text-xs font-bold uppercase tracking-wide text-[#64748B]">
                  Difficulty
                </label>
                <select
                  id="custom-level"
                  value={customDifficulty}
                  onChange={(e) =>
                    setCustomDifficulty(e.target.value as "beginner" | "intermediate" | "advanced")
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#172554] outline-none focus:border-[#4338CA]"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>
          ) : activeTopic ? (
            <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-[#172554]">
              <p className="font-bold text-[#4338CA]">Suggested Talking Points</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#64748B]">
                {activeTopic.suggestedPoints.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </Card>

      {!webSpeechSupported && (
        <Alert variant="info" title="Browser Live Speech Recognition Unavailable">
          Your current browser does not expose the Web Speech API. You can still record your voice with the microphone and use <strong>Transcribe Audio via AI</strong> (when Gemini API is configured) or type/edit your transcript below.
        </Alert>
      )}

      {!mediaSupported && (
        <Alert variant="error" title="Microphone Recording Unsupported">
          MediaRecorder or microphone APIs are unavailable in this browser context.
        </Alert>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {/* Recorder & Transcript Card */}
      <Card>
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                status === "recording"
                  ? "bg-red-100 text-[#DC2626] animate-pulse"
                  : "bg-indigo-50 text-[#4338CA]"
              }`}
            >
              <Mic className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#172554]">Voice Recorder & Live Waveform</p>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B]">
                <Clock className="h-3.5 w-3.5" />
                Timer: <span className="font-mono text-[#172554]">{formatTimer(elapsedSeconds)}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {status !== "recording" ? (
              <Button
                type="button"
                onClick={startRecording}
                disabled={status === "requesting_mic" || status === "evaluating"}
              >
                <Mic className="h-4 w-4" />
                {status === "requesting_mic" ? "Requesting Mic..." : "Start Recording"}
              </Button>
            ) : (
              <Button type="button" variant="danger" onClick={stopRecording}>
                <Square className="h-4 w-4" />
                Stop Recording
              </Button>
            )}

            <Button type="button" variant="outline" onClick={resetPractice}>
              <RotateCcw className="h-4 w-4" />
              Retry
            </Button>
          </div>
        </div>

        <div className="mt-4">
          <WaveformVisualizer analyser={analyserRef.current} isRecording={status === "recording"} />
        </div>

        {audioUrl && (
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <Volume2 className="h-4.5 w-4.5 text-[#4338CA]" />
              <audio controls src={audioUrl} className="h-9 max-w-full" />
            </div>
            <Button
              type="button"
              variant="secondary"
              loading={status === "transcribing"}
              onClick={transcribeViaServer}
            >
              <Sparkles className="h-4 w-4" />
              Transcribe Audio via AI
            </Button>
          </div>
        )}

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <label htmlFor="transcript-editor" className="block text-sm font-bold text-[#172554]">
              Speech Transcript (Review & Edit Before Evaluation)
            </label>
            {interimText && (
              <span className="text-xs italic text-[#06B6D4]">Hearing: &quot;{interimText}&quot;</span>
            )}
          </div>
          <textarea
            id="transcript-editor"
            rows={5}
            value={editedTranscript}
            onChange={(e) => {
              latestTranscriptRef.current = e.target.value;
              setEditedTranscript(e.target.value);
              if (!rawTranscript) setRecognitionSource("manual_edit");
            }}
            placeholder="Speak into your microphone to see your live transcript here, or review/edit your spoken words before submitting for AI evaluation..."
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-[#172554] outline-none transition focus:border-[#4338CA] focus:ring-2 focus:ring-[#4338CA]/20"
          />

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#64748B]">
              {editedTranscript.trim().split(/\s+/).filter(Boolean).length} words captured
            </p>
            <Button
              type="button"
              loading={status === "evaluating"}
              disabled={status === "recording" || editedTranscript.trim().length < 5}
              onClick={() => submitEvaluation()}
            >
              <Send className="h-4 w-4" />
              Submit for AI Evaluation
            </Button>
          </div>
        </div>
      </Card>

      {/* Structured AI Evaluation Feedback */}
      {feedback && (
        <div className="space-y-4">
          <Alert variant="info" title="Pronunciation Assessment Scope">
            <div className="flex items-start gap-2">
              <span>
                {pronunciationNotice ||
                  "Pronunciation scoring requires a dedicated acoustic speech assessment service, which is not configured. Below is your transcript-based grammar, vocabulary, sentence construction, and fluency evaluation."}
              </span>
            </div>
          </Alert>

          <Card>
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <Badge variant="success">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Transcript Evaluation Saved
                </Badge>
                <h3 className="mt-2 text-lg font-bold text-[#172554]">Speaking Feedback Summary</h3>
                <p className="mt-1 text-sm text-[#64748B]">{feedback.summary}</p>
              </div>
              <div className="shrink-0 rounded-2xl bg-indigo-50 px-5 py-3 text-center">
                <span className="block text-xs font-semibold text-[#64748B]">Transcript Score</span>
                <span className="text-3xl font-bold text-[#4338CA]">{feedback.overallScore}%</span>
              </div>
            </div>

            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="text-sm font-bold text-[#172554]">Grammar Mistakes</h4>
                {feedback.grammarMistakes.length === 0 ? (
                  <p className="mt-2 text-sm text-[#16A34A]">No major grammar errors detected in your transcript.</p>
                ) : (
                  <ul className="mt-2.5 space-y-2.5 text-xs">
                    {feedback.grammarMistakes.map((m, idx) => (
                      <li key={idx} className="rounded-lg bg-slate-50 p-2.5">
                        <p className="text-[#DC2626] line-through">{m.original}</p>
                        <p className="font-semibold text-[#16A34A]">{m.corrected}</p>
                        <p className="mt-1 text-[#64748B]">{m.explanation}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="text-sm font-bold text-[#172554]">Corrected & Improved Sentences</h4>
                <ul className="mt-2.5 space-y-2 text-xs">
                  {feedback.sentenceImprovements.map((s, idx) => (
                    <li key={idx} className="rounded-lg bg-indigo-50/50 p-2.5">
                      <p className="text-[#64748B]">Original: {s.original}</p>
                      <p className="mt-1 font-semibold text-[#4338CA]">Improved: {s.improved}</p>
                    </li>
                  ))}
                  {feedback.correctedSentences.map((cs, idx) => (
                    <li key={`cs-${idx}`} className="rounded-lg bg-green-50/60 p-2.5 text-green-900">
                      {cs}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="text-sm font-bold text-[#172554]">Vocabulary Suggestions</h4>
                <ul className="mt-2.5 space-y-2 text-xs">
                  {feedback.vocabularySuggestions.map((v, idx) => (
                    <li key={idx} className="rounded-lg bg-slate-50 p-2.5">
                      <span className="text-[#64748B]">{v.usedOrMissing}</span> →{" "}
                      <strong className="text-[#7C3AED]">{v.betterAlternative}</strong>
                      <p className="mt-0.5 text-[#64748B]">{v.reason}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 p-4">
                <h4 className="text-sm font-bold text-[#172554]">Fluency & Practice Plan</h4>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{feedback.fluencyFeedback}</p>
                <p className="mt-3 text-xs font-bold text-[#172554]">Areas to Improve</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-[#64748B]">
                  {feedback.areasToImprove.map((a, idx) => (
                    <li key={idx}>{a}</li>
                  ))}
                </ul>
                <p className="mt-3 text-xs font-bold text-[#172554]">Suggested Exercises</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-[#4338CA]">
                  {feedback.suggestedExercises.map((ex, idx) => (
                    <li key={idx}>{ex}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Voice Practice History */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#4338CA]" />
            <h3 className="text-base font-bold text-[#172554]">Practice History</h3>
          </div>
          <span className="text-xs text-[#64748B]">{history.length} recent sessions</span>
        </div>

        {loadingHistory ? (
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
        ) : history.length === 0 ? (
          <EmptyState
            icon={Info}
            title="No voice practice sessions yet"
            description="Record and evaluate your first speaking session above to save your feedback history."
          />
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#172554]">{item.topicTitle}</span>
                    <Badge variant="indigo">{item.difficulty}</Badge>
                  </div>
                  <p className="mt-1 truncate text-xs text-[#64748B]">
                    {item.transcript || "Completed topic session"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-xs font-semibold">
                  <span className="text-[#64748B]">{item.durationSeconds}s</span>
                  {item.overallScore !== null && (
                    <Badge variant="success">{item.overallScore}%</Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function VoicePracticePage() {
  return (
    <Suspense fallback={<Card>Loading Voice Practice studio...</Card>}>
      <VoicePracticeInner />
    </Suspense>
  );
}
