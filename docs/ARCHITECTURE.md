# Architecture & Implementation Plan — AI English Speaking Practice Assistant

## 1. System Architecture Overview

This application is built as a full-stack, type-safe Next.js (App Router) + TypeScript web application backed by PostgreSQL (supporting both standard PostgreSQL / Supabase via `DATABASE_URL` and zero-config local embedded PostgreSQL via `@electric-sql/pglite` for local execution and automated testing) and an abstracted AI service layer defaulting to Google Gemini (`@google/genai`).

### Core Architectural Layers

1. **Presentation Layer (`src/app/`, `src/components/`)**:
   - Responsive EdTech SaaS shell with collapsible sidebar, top navigation bar, and mobile drawer navigation.
   - Strict adherence to the specified Indigo/Violet/Cyan palette (`#4338CA`, `#7C3AED`, `#06B6D4`, `#F8FAFC`, `#FFFFFF`, `#172554`, `#64748B`, `#16A34A`, `#DC2626`) and `lucide-react` iconography.
   - Dedicated App Router pages for Dashboard, Voice Practice, Daily Topics, Speech Generator, Grammar Checker, Vocabulary Builder, AI Conversation, Practice Games, Analytics, Profile & Settings, and Auth (`/login`, `/register`, `/forgot-password`, `/reset-password`).

2. **API & Security Layer (`src/app/api/`, `src/lib/auth/`, `src/lib/security/`)**:
   - Server-side input validation using `zod` on every endpoint.
   - Session authentication via `scrypt` password hashing (Node `crypto`) and HTTP-only database-backed session tokens (`sessions` table).
   - Optional Google OAuth 2.0 flow activated only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are configured.
   - Rate limiting on auth and AI endpoints.
   - Strict user data isolation: every repository query scopes by authenticated `session.userId`.

3. **AI & Prompt Engineering Layer (`src/lib/ai/`)**:
   - **Provider Abstraction** (`src/lib/ai/provider.ts`): `AIProvider` interface with `GeminiProvider` implementation. Never exposes keys to client components. Returns explicit `AI_NOT_CONFIGURED` / `AI_UNAVAILABLE` errors when `GEMINI_API_KEY` is missing or fails—never substitutes mock AI responses.
   - **Structured Prompt Templates** (`src/lib/ai/prompts/`):
     1. `grammarCorrection.ts` — Role-based, contextual, few-shot structured JSON correction without altering original meaning.
     2. `speechGeneration.ts` — Natural 2–3 minute spoken speeches calibrated to difficulty and tone.
     3. `vocabularySuggestions.ts` — Context-rich definitions, simple explanations, examples, and synonyms.
     4. `conversationAssistant.ts` — Patient English tutor persona with scenario context, follow-up questions, and non-intrusive gentle corrections.
     5. `speakingFeedback.ts` — Transcript-based speaking evaluation (grammar, vocabulary, sentence structure, fluency indicators, exercises) without fabricated acoustic pronunciation scores.
     6. `learningRecommendations.ts` — Personalized exercise recommendations based on real user activity.
   - Every AI response is parsed and validated against a strict `zod` schema before reaching the UI or database.

4. **Speech & Voice Processing Layer (`src/lib/speech/`, `src/components/voice/`)**:
   - Live browser audio capture via `MediaRecorder` + Web Audio API `AnalyserNode` for real-time animated waveform visualization and playback.
   - Speech-to-text via Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) with editable transcript review, plus optional server-side Gemini multimodal audio transcription (`/api/voice/transcribe`) when `GEMINI_API_KEY` is configured.
   - Honest acoustic pronunciation gating: pronunciation scoring is only enabled if a dedicated acoustic service (e.g., Azure Speech Pronunciation Assessment) is configured; otherwise the UI clearly explains the limitation and provides transcript-based speaking feedback.

5. **Database Layer (`src/lib/db/`)**:
   - Repeatable PostgreSQL SQL migrations (`src/lib/db/migrations/001_initial_schema.sql`).
   - Unified `DatabaseClient` supporting `pg.Pool` (when `DATABASE_URL` points to PostgreSQL / Supabase) and `@electric-sql/pglite` (real embedded PostgreSQL on disk in `./data/pgdata` when `DATABASE_URL` is unset).
   - 14 normalized tables covering users, sessions, password resets, profiles, settings, practice sessions, speech transcripts, grammar corrections, generated speeches, saved vocabulary, conversation sessions/messages, quiz attempts, and daily learning statistics.

## 2. Folder Structure

```text
src/
├── app/
│   ├── (auth)/login, register, forgot-password, reset-password
│   ├── (dashboard)/dashboard, voice-practice, topics, speech-generator,
│   │   grammar-checker, vocabulary, conversation, games, analytics, profile
│   └── api/
│       ├── auth/ (register, login, logout, me, providers, google, forgot-password, reset-password)
│       ├── dashboard/
│       ├── voice/ (transcribe, evaluate, sessions)
│       ├── topics/ (list, complete)
│       ├── speech/ (generate, list, [id])
│       ├── grammar/ (check, history)
│       ├── vocabulary/ (daily, lookup, saved, [id], quiz)
│       ├── conversation/ (sessions, [id], message)
│       ├── games/ (questions, submit, history)
│       ├── analytics/
│       ├── profile/
│       └── health/
├── components/
│   ├── layout/ (AppShell, Sidebar, TopBar, ServiceStatusBadge)
│   ├── charts/ (WeeklyActivityChart, PerformanceTrendChart)
│   ├── voice/ (WaveformVisualizer, VoiceRecorder)
│   └── ui/ (Card, Button, Badge, Modal, EmptyState, Alert)
├── data/
│   ├── dailyTopics.ts (Curated multi-category topics across Beginner/Intermediate/Advanced)
│   ├── vocabularySeed.ts (Curated daily words by proficiency)
│   └── practiceGamesBank.ts (Validated questions across 5 game modes)
└── lib/
    ├── ai/ (provider.ts, gemini.ts, schemas.ts, prompts/*)
    ├── auth/ (password.ts, session.ts, rateLimit.ts)
    ├── db/ (index.ts, migrate.ts, migrations/*, repositories/*)
    └── speech/ (pronunciation.ts)
```
