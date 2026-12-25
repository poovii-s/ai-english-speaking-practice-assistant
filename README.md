# AI English Speaking Practice Assistant

A full-stack EdTech SaaS web application built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL**, and **Google Gemini AI** with structured prompt engineering.

## Features Implemented

1. **Secure Authentication & Session Management**:
   - Email/password registration and login using Node `crypto.scrypt` password hashing and HTTP-only database-backed session tokens.
   - Optional Google OAuth 2.0 sign-in (automatically enabled when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set).
   - Password recovery flow (`/forgot-password`, `/reset-password`) with SMTP email support and authenticated password change in Profile Settings.
   - Protected routes and strict per-user data isolation.

2. **Interactive Personalized Dashboard**:
   - Real-time metrics computed directly from stored user activity (sessions, speaking minutes, learning streak, saved vocabulary, average performance, 7-day weekly progress chart, recent activities, and level-matched recommendations).
   - Proper empty states for new users with zero fabricated metrics.

3. **AI Voice Practice Module (`/voice-practice`)**:
   - Microphone recording via `MediaRecorder` + live Web Audio API (`AnalyserNode`) waveform visualization, timer, audio playback, and graceful permission/browser error handling.
   - Real speech transcription via browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) and optional server-side Gemini multimodal audio transcription (`/api/voice/transcribe`).
   - Editable transcript review before submitting for structured AI evaluation (grammar mistakes, corrected sentences, vocabulary suggestions, sentence improvements, fluency feedback, areas to improve, and suggested exercises).
   - Honest acoustic pronunciation limitation handling: never generates arbitrary pronunciation scores via an LLM. Dedicated acoustic pronunciation assessment activates only when `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` are configured.

4. **Daily English Speaking Topics (`/topics`)**:
   - Curated topics across all 10 categories (`Daily Life`, `Education`, `Technology`, `Career`, `Health`, `Travel`, `Environment`, `Personal Experiences`, `Social Issues`, `Communication Skills`) and 3 difficulty levels (`beginner`, `intermediate`, `advanced`), with direct launch into Voice Practice and completion tracking.

5. **AI Speech Generator (`/speech-generator`)**:
   - Generates natural 2–3 minute spoken speeches tailored to topic, difficulty, duration, and tone, returning structured title, introduction, main content, conclusion, important vocabulary, and useful phrases, with Copy, Listen (browser TTS), Regenerate, and Save/Delete persistence.

6. **AI Grammar Checker (`/grammar-checker`)**:
   - Analyzes sentences/paragraphs for grammar, spelling, punctuation, and sentence construction without altering original meaning, highlighting original vs. corrected segments and saving check history.

7. **AI Vocabulary Builder (`/vocabulary`)**:
   - Daily vocabulary bank, search, AI word lookup (`/api/vocabulary/lookup`), favorite collection management, mastery tracking, and an interactive vocabulary quiz.

8. **AI Conversation Practice (`/conversation`)**:
   - 9 realistic roleplay scenarios (`Self Introduction`, `Job Interview`, `College Conversation`, `Workplace Communication`, `Ordering Food`, `Shopping`, `Travel`, `Everyday Conversations`, `Group Discussion`) with context retention, follow-up questions, gentle non-intrusive corrections, optional browser voice dictation/playback, and persistent conversation history.

9. **Practice Games (`/games`)**:
   - 5 interactive games (`Vocabulary Quiz`, `Grammar Quiz`, `Fill in the Blanks`, `Sentence Correction`, `Word Meaning Challenge`) with server-side answer validation, duplicate-proof scoring, detailed explanations, and persistent attempt history.

10. **Performance Analytics (`/analytics`) & Profile Settings (`/profile`)**:
    - 7-day and 30-day activity charts, grammar error trend chart, quiz history, proficiency & goal management, and application preferences.

## Environment Setup

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

### Required / Optional Environment Variables

| Variable | Required? | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | **Required for live AI features** | Enables Grammar Checker, Speech Generator, AI Conversation, AI Vocabulary Lookup, Speaking Feedback, and Audio Transcription. Without it, AI endpoints honestly return `503 AI_NOT_CONFIGURED`. |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite` (with automatic fallback if a deprecated model such as `gemini-2.5-flash` returns 404). |
| `DATABASE_URL` | Optional | Standard PostgreSQL / Supabase connection string. When left blank, the app automatically uses embedded PostgreSQL (`@electric-sql/pglite`) persisted to `./data/pgdata`. |
| `SESSION_SECRET` | Recommended | Secret key used for HMAC token hashing. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional | Enables "Continue with Google" OAuth 2.0 login. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional | Enables password recovery email delivery. |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Optional | Enables dedicated acoustic pronunciation assessment integration. |

## Running Locally

```bash
npm install
npm run db:migrate   # Optional: migrations also run automatically on startup
npm run dev
```

Open `http://localhost:3000`.

## Verification & Testing Commands

```bash
npm test                                      # Run Vitest unit and database integration tests (19 tests)
npm run typecheck                             # Run strict TypeScript compiler checks
npm run lint                                  # Run Next.js ESLint checks
npm run build                                 # Build production bundle
node tests/e2e/live-server-e2e.mjs            # Run production E2E suite (auth, DB, gating, all 10 pages)
node --env-file=.env.local tests/e2e/live-gemini-e2e.mjs  # Run live Gemini API + DB persistence E2E suite
```

## Project Documentation

- [Architecture & Implementation Plan](docs/ARCHITECTURE.md)
- [API Documentation](API_DOCUMENTATION.md)
- [Testing & Verification Report](TESTING_REPORT.md)
- [Capstone Project Report (DOCX / PDF)](project-report/)

## Known Limitations & Browser Notes

- **Browser Extension Hydration Warnings (Grammarly)**: In Next.js development mode, third-party browser extensions such as Grammarly inject DOM attributes (`data-new-gr-c-s-check-loaded`, `data-gr-ext-installed`) onto `<body>` before React hydration completes, causing a hydration mismatch warning on `src/app/layout.tsx`. Verified in an extension-free browser that zero application-level hydration warnings or console errors exist. Disabling Grammarly on `localhost` eliminates the warning.
- **Acoustic Pronunciation Assessment**: Browser `MediaRecorder` outputs WebM/Opus audio, whereas Azure Speech Pronunciation Assessment requires server-side PCM/WAV audio transcoding (e.g., `ffmpeg`) plus Azure Speech integration. Because `ffmpeg` and Azure transcoding infrastructure are not bundled here, speaking evaluations honestly use transcript-based feedback instead of fabricated scores.
- **Scheduled Daily Email Reminders**: While `email_reminders` exists in the `user_settings` database schema, automated daily reminder emails require a background cron/job scheduler and configured SMTP credentials and are therefore marked unavailable in the local profile settings UI.
