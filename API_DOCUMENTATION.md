# API Documentation — AI English Speaking Practice Assistant

All backend endpoints are implemented as Next.js App Router Route Handlers under `src/app/api/`. Request bodies are validated server-side with `zod`, errors are normalized via `handleApiError` in `src/lib/api/helpers.ts`, and all user-scoped data endpoints enforce authentication through HTTP-only session cookies (`eng_coach_session`).

---

## 1. Error & Status Code Conventions

| Status Code | Error Code | Meaning |
| :--- | :--- | :--- |
| `200` / `201` | — | Request succeeded (or resource created). |
| `400` | `VALIDATION_ERROR` | Request body failed `zod` validation or business rule check; includes `details` array. |
| `401` | `UNAUTHORIZED` | Missing, expired, or invalid `eng_coach_session` cookie. |
| `404` | — | Requested resource not found or not owned by authenticated user. |
| `409` | — | Duplicate resource conflict (e.g., email already registered, word already saved). |
| `422` | `EMPTY_TRANSCRIPT` | Audio recording contained no intelligible speech. |
| `429` | `AI_RATE_LIMITED` / Rate Limit | Sliding-window endpoint limit or upstream Gemini quota exceeded. |
| `502` | `AI_INVALID_RESPONSE` / `AI_INVALID_KEY` | Upstream Gemini response failed JSON/Zod validation, model not found, or key rejected. |
| `503` | `AI_NOT_CONFIGURED` / `AI_UNAVAILABLE` / `SMTP_NOT_CONFIGURED` | Required external credential (`GEMINI_API_KEY` or SMTP) is not configured or upstream is unreachable. |

---

## 2. Complete Endpoint Reference (37 Handlers Across 26 Routes)

### 2.1 System & Health

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Reports database connectivity/driver (`pglite` or `pg`), AI configuration status, Google OAuth availability, SMTP status, and acoustic pronunciation capability. | No |

### 2.2 Authentication & Session Management

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Creates a new user (`users`), `user_profiles`, and `user_settings` inside a DB transaction using `scrypt` password hashing, and sets an HTTP-only session cookie. Rate-limited (15/15m per IP). | No |
| `POST` | `/api/auth/login` | Verifies email/password against stored `scrypt` hash, creates DB session, sets HTTP-only cookie. Rate-limited (20/15m per IP). | No |
| `POST` | `/api/auth/logout` | Deletes session record from `sessions` and clears `eng_coach_session` cookie. | Optional |
| `GET` | `/api/auth/me` | Returns the authenticated user's profile summary and `user_settings`. | Yes |
| `GET` | `/api/auth/providers` | Returns `{ google: boolean, emailPassword: true }` based on `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. | No |
| `GET` | `/api/auth/google` | Initiates Google OAuth 2.0 authorization redirect with CSRF `state` cookie when configured (`503` otherwise). | No |
| `GET` | `/api/auth/google/callback` | Exchanges OAuth code for profile, upserts user/profile/settings, creates session cookie, and redirects to `/dashboard`. | No |
| `POST` | `/api/auth/forgot-password` | Generates single-use 1-hour reset token and sends email via SMTP when configured; returns `503 SMTP_NOT_CONFIGURED` if SMTP is unset. Rate-limited (5/15m per IP). | No |
| `POST` | `/api/auth/reset-password` | Validates reset token hash, updates `password_hash`, marks token used, and invalidates existing sessions. | No |

### 2.3 Dashboard & Analytics

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard` | Aggregates real user totals (sessions, speaking minutes, today's minutes, streak, saved vocabulary, average performance), 7-day weekly progress series, recent activities, and AI-personalized recommendations (`buildLearningRecommendationsPrompt`) with deterministic fallback. | Yes |
| `GET` | `/api/analytics` | Returns summary metrics, 7-day & 30-day activity series, grammar error trend (`grammar_corrections`), and recent quiz attempts (`quiz_attempts`). | Yes |

### 2.4 AI Voice Practice & Speech Recognition

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/voice/transcribe` | Accepts `multipart/form-data` (`audio` file, max 12 MB) and transcribes speech via Gemini multimodal `transcribeAudio`. Rate-limited (20/10m per user). | Yes |
| `POST` | `/api/voice/evaluate` | Validates transcript, invokes `buildSpeakingFeedbackPrompt` via `getAIProvider()`, stores `practice_sessions` + `speech_transcripts`, updates `learning_statistics`, and returns structured feedback plus honest `pronunciation` scope notice. Rate-limited (25/15m per user). | Yes |
| `GET` | `/api/voice/sessions` | Lists up to 25 most recent `practice_sessions` joined with `speech_transcripts` for the current user. | Yes |

### 2.5 Daily Speaking Topics

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/topics` | Returns the 10 categories, curated `DAILY_TOPICS` bank, and `completedTopicIds` for the authenticated user. | Yes |
| `POST` | `/api/topics` | Marks a topic completed in `practice_sessions` and increments `learning_statistics`. | Yes |

### 2.6 AI Speech Generator

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/speech` | Lists saved `generated_speeches` (`is_saved = TRUE`) for the authenticated user (up to 30). | Yes |
| `POST` | `/api/speech` | Generates a 2–3 minute structured speech (`buildSpeechGenerationPrompt`), persists to `generated_speeches`, and increments `learning_statistics`. Rate-limited (20/15m per user). | Yes |
| `PATCH` | `/api/speech/[id]` | Toggles `is_saved` flag for a speech owned by the user. | Yes |
| `DELETE` | `/api/speech/[id]` | Deletes a generated speech owned by the user. | Yes |

### 2.7 AI Grammar Checker

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/grammar` | Returns up to 20 recent `grammar_corrections` entries for the user. | Yes |
| `POST` | `/api/grammar` | Validates input (3–5000 chars), invokes `buildGrammarCorrectionPrompt`, preserves exact `originalText`, saves to `grammar_corrections`, and increments `learning_statistics`. Rate-limited (30/15m per user). | Yes |

### 2.8 AI Vocabulary Builder

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/vocabulary` | Returns curated `DAILY_VOCABULARY_SEED` and user's `saved_vocabulary` collection. | Yes |
| `POST` | `/api/vocabulary` | Saves a word to `saved_vocabulary` (rejects duplicates with `409`) and increments `learning_statistics`. | Yes |
| `POST` | `/api/vocabulary/lookup` | Looks up any English word/phrase using `buildVocabularyLookupPrompt` calibrated to user proficiency. Rate-limited (30/15m per user). | Yes |
| `PATCH` | `/api/vocabulary/[id]` | Updates `mastery_level` (0–5) or `is_favorite` and `last_reviewed_at`. | Yes |
| `DELETE` | `/api/vocabulary/[id]` | Removes a word from the user's `saved_vocabulary` collection. | Yes |

### 2.9 AI Conversation Practice

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/conversation` | Lists all 9 `CONVERSATION_SCENARIOS` and up to 25 `conversation_sessions` for the user. | Yes |
| `POST` | `/api/conversation` | Starts a new scenario session, inserts the opening tutor message, and updates `learning_statistics`. | Yes |
| `GET` | `/api/conversation/[id]` | Returns session metadata and ordered `conversation_messages` for a session owned by the user. | Yes |
| `POST` | `/api/conversation/[id]` | Sends learner message, runs `buildConversationPrompt` with recent history, stores both turns + optional `language_feedback`, and returns them. Rate-limited (40/15m per user). | Yes |
| `DELETE` | `/api/conversation/[id]` | Deletes a conversation session (cascading to messages) owned by the user. | Yes |

### 2.10 Practice Games

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/games` | Returns metadata for all 5 game types, filtered questions (without exposing `correctIndex`), and up to 15 recent `quiz_attempts`. | Yes |
| `POST` | `/api/games` | Deduplicates submitted question IDs, grades answers server-side against `PRACTICE_QUESTIONS_BANK`, persists `quiz_attempts`, and updates `learning_statistics`. | Yes |

### 2.11 User Profile & Settings

| Method | Endpoint | Purpose | Auth Required |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/profile` | Returns joined `users`, `user_profiles`, and `user_settings` fields for the authenticated user. | Yes |
| `PUT` | `/api/profile` | Updates `name`, proficiency, preferred difficulty, daily target (5–180 min), goals, bio, native language, and `user_settings` atomically. | Yes |
| `PATCH` | `/api/profile` | Verifies `currentPassword` and updates `password_hash` with `scrypt` for email/password accounts. | Yes |
