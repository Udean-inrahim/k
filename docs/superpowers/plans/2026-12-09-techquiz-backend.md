# TechQuiz Backend and Exam Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add secure account access and server-scored, persistent algorithm exams while keeping technology and term quizzes available as practice.

**Architecture:** Keep Vite frontend and add same-origin Vercel Functions backed by Neon PostgreSQL. Server owns credentials, sessions, email reset/verification tokens, exam question bank, timing, scoring, and attempt persistence. Frontend consumes API and keeps practice local.

**Tech Stack:** React, Vite, Vercel Functions, Node.js, Neon PostgreSQL, PostgreSQL migrations, Vitest, browser verification. Use a maintained Argon2id password hashing package, `@neondatabase/serverless`, and Resend for transactional email; do not deploy email flows until verified sender and API key exist.

**Spec:** `docs/superpowers/specs/2026-12-09-techquiz-backend-design.md`

## Global Constraints

- Keep Neon access server-only through `DATABASE_URL`; never expose credentials through Vite client variables or source control.
- Rotate exposed Neon credential before configuring the replacement as a Vercel secret.
- Sessions use opaque tokens, persist only token hashes, and use `HttpOnly`, `Secure` in production, `SameSite=Lax` cookies.
- Protect cookie-authenticated state changes against CSRF; validate/normalize inputs; use parameterized SQL; rate-limit auth endpoints; avoid logging secrets.
- Reset and verification tokens are random, single-use, expiring, and stored only as hashes.
- Exam uses 25 server-selected questions, 30-minute immutable deadline, score 0–100, pass threshold 70, repeat attempts allowed, and every attempt recorded.
- Never send exam answer keys or explanations before finalization. Never trust client-submitted score, duration, or pass status.
- Practice stays available without an account and continues using explicitly local practice scores.
- Do not claim production readiness before authorized Vercel access, rotated Neon secret, email credentials/sender, migrations, and end-to-end verification.

## Review Focus

- Neon unavailable or malformed configuration: API returns safe errors without leaking connection details; test missing environment and connection failure.
- Expired/reused reset or verification token: reject it and prove second consumption fails.
- Concurrent duplicate answer/final-submit requests: persist at most one answer per question and immutable final result; test repeated requests.
- Deadline boundary and delayed client clock: server time controls acceptance and timeout finalization; test at and after deadline.
- Cookie/CSRF/cross-origin requests: reject unsafe origins and missing/invalid CSRF proof; test cross-origin mutation and logout/session revocation.

---

## File Structure

- `api/auth/*.js`: Vercel HTTP handlers for registration, login, logout, session, verification, and password reset.
- `api/exams/*.js`: handlers for attempt creation, question retrieval, answer submission, and finalization.
- `api/_lib/*.js`: shared database, validation, password, session, CSRF, rate-limit, email, and HTTP helpers.
- `api/_lib/exam-bank.js`: server-only algorithm exam questions and answer keys with stable IDs.
- `migrations/*.sql`: ordered PostgreSQL schema migrations.
- `src/lib/api.js`: same-origin API client and structured error handling.
- `src/App.jsx`: mode labels, auth state, practice/assessment routing, and exam UI composition.
- `src/components/Auth*.jsx`, `src/components/Exam*.jsx`: focused accessible forms and exam controls/results.
- `src/styles.css`: responsive states for added views and controls.
- `tests/unit`, `tests/api`, `tests/browser`: utility, handler, and end-to-end coverage.
- `.env.example`, `README.md`: variable names and safe setup/deploy/migration instructions, no real secrets.

## Tasks

### Task 1: Add test and server foundations

**Files:**
- Modify: `package.json`
- Create: `api/_lib/http.js`
- Create: `api/_lib/env.js`
- Create: `api/_lib/db.js`
- Create: `vitest.config.js`
- Create: `tests/unit/env.test.js`
- Create: `.env.example`

**Interfaces:**
- Produces `requireEnv(name) -> string`, `json(status, body, headers?) -> Response`, and `getDb() -> database client`.

- [ ] Add test for missing `DATABASE_URL` and safe error response without value disclosure.
- [ ] Run test and confirm failure.
- [ ] Add Vitest and server-compatible PostgreSQL client dependencies; implement the helpers.
- [ ] Run `npm test -- --run`; expect env tests pass.
- [ ] Commit foundation.

### Task 2: Create schema and migration workflow

**Files:**
- Create: `migrations/001_auth.sql`
- Create: `migrations/002_exams.sql`
- Create: `scripts/migrate.js`
- Create: `tests/unit/migration.test.js`
- Modify: `package.json`

**Interfaces:**
- Consumes `getDb()` from Task 1.
- Produces migration tables `users`, `sessions`, `email_verification_tokens`, `password_reset_tokens`, `exam_attempts`, `exam_attempt_answers`; command `npm run db:migrate` applies ordered migrations and records applied filenames.

- [ ] Test migration ordering and idempotent migration tracking using an isolated test database or SQL-level fixture.
- [ ] Run test and confirm failure.
- [ ] Implement constrained schema with unique normalized email, foreign keys, status checks, token hashes, attempt deadline/status, score range, and unique `(attempt_id, question_id)` answers.
- [ ] Run migration tests; expect pass. Do not target production Neon until access and rotated credentials are configured.
- [ ] Commit schema/migration workflow.

### Task 3: Build auth primitives and registration/login/session/logout

**Files:**
- Create: `api/_lib/password.js`
- Create: `api/_lib/session.js`
- Create: `api/_lib/csrf.js`
- Create: `api/_lib/rate-limit.js`
- Create: `api/_lib/auth.js`
- Create: `api/auth/register.js`
- Create: `api/auth/login.js`
- Create: `api/auth/logout.js`
- Create: `api/auth/session.js`
- Create: `tests/unit/auth.test.js`
- Create: `tests/api/auth.test.js`

**Interfaces:**
- Produces `hashPassword(password) -> Promise<string>`, `verifyPassword(hash, password) -> Promise<boolean>`, `createSession(userId) -> Promise<session>`, `requireUser(request) -> Promise<user|null>`.
- Endpoints: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/session`.

- [ ] Test password verification, token hash-only persistence, cookie attributes, expiry, login generic errors, origin/CSRF enforcement, rate limits, and logout revocation.
- [ ] Run auth tests and confirm expected failures.
- [ ] Implement Argon2id password hashing, random opaque sessions, safe cookie handling, and handlers with parameterized SQL.
- [ ] Run `npm test -- --run`; expect auth tests pass.
- [ ] Commit auth endpoints.

### Task 4: Add verified registration and password reset email flows

**Files:**
- Create: `api/_lib/email.js`
- Create: `api/auth/verify.js`
- Create: `api/auth/password/forgot.js`
- Create: `api/auth/password/reset.js`
- Create: `tests/api/password-reset.test.js`
- Create: `tests/api/email-verification.test.js`
- Modify: `api/auth/register.js`
- Modify: `.env.example`
- Modify: `README.md`

**Interfaces:**
- Produces `sendTransactionalEmail({to, subject, text, html}) -> Promise<void>` using Resend, configured only via server-side `RESEND_API_KEY` and `EMAIL_FROM`.
- Tokens are random, expiring, single-use, stored only as hashes; verified status gates exam creation but not practice.

- [ ] Test generic forgot-password response, no-account-enumeration, email-provider failure, token expiry, single use, session revocation after reset, and verification gating.
- [ ] Run tests and confirm failure.
- [ ] Implement email flows. Return safe operational error when provider secrets are absent; do not log token or recipient secrets.
- [ ] Run tests; expect pass. Live email proof requires configured Resend sender and credentials.
- [ ] Document required environment values and commit.

### Task 5: Implement server-owned exam bank and attempt API

**Files:**
- Create: `api/_lib/exam-bank.js`
- Create: `api/_lib/exam-service.js`
- Create: `api/exams/attempts.js`
- Create: `api/exams/attempt.js`
- Create: `api/exams/answer.js`
- Create: `api/exams/submit.js`
- Create: `tests/unit/exam-service.test.js`
- Create: `tests/api/exam.test.js`
- Modify: `migrations/002_exams.sql`

**Interfaces:**
- Produces `createAttempt(userId, now)`, `getAttempt(userId, attemptId, now)`, `answerQuestion(userId, attemptId, questionId, optionId, now)`, `finalizeAttempt(userId, attemptId, now)`.
- Create response includes attempt ID, start/deadline, question IDs, prompts, and options only. Final response includes server-calculated score, correct count, pass state, elapsed time, and terminal status.

- [ ] Test exact 25-question selection, no correct-answer leakage, owner isolation, duplicate answer rejection, deadline boundary, timeout finalization, forged score rejection, and immutable repeated finalization.
- [ ] Run tests and confirm failure.
- [ ] Move 25-question exam bank with stable IDs and answer keys into server-only code; implement transactional attempt/answer/finalization operations and server-side scoring.
- [ ] Run `npm test -- --run`; expect exam unit/API tests pass.
- [ ] Commit exam service and endpoints.

### Task 6: Add frontend API client and authentication UI

**Files:**
- Create: `src/lib/api.js`
- Create: `src/components/AuthForm.jsx`
- Create: `src/components/PasswordResetForm.jsx`
- Modify: `src/App.jsx`
- Modify: `src/styles.css`
- Create: `tests/unit/api-client.test.js`

**Interfaces:**
- Produces `apiRequest(path, {method, body, csrfToken}) -> Promise<JSON>` with same-origin credentials, structured API errors, and CSRF handling.
- Auth UI supports login, registration, email verification feedback, forgot/reset password, pending/error/success states, and logout.

- [ ] Test API client credential and error behavior; confirm test failure.
- [ ] Implement client and accessible auth views with visible labels, focus indication, keyboard support, and navigation session state.
- [ ] Run unit tests and `npm run build`; expect pass.
- [ ] Commit auth frontend.

### Task 7: Convert existing modes into practice and exam flows

**Files:**
- Create: `src/components/ExamView.jsx`
- Create: `src/components/ExamResult.jsx`
- Modify: `src/App.jsx`
- Modify: `src/styles.css`
- Create: `tests/browser/practice-and-exam.spec.js`

**Interfaces:**
- Practice mode retains local randomized questions, lives, immediate feedback, and local score label.
- Exam UI calls attempt endpoints, shows 30-minute server deadline countdown, supports reload/resume, submits without revealing interim correctness, and presents persisted authoritative result.

- [ ] Add tests verifying card labels, practice remains usable logged out, exam requires verified login, no answer feedback appears during exam, and exam result uses API response.
- [ ] Run browser tests and confirm failure.
- [ ] Implement UI states: loading, empty history, API error/retry, unauthenticated, active, expired, submitted, and result. Style responsive keyboard-operable controls at mobile and desktop sizes.
- [ ] Run browser tests and `npm run build`; expect all pass.
- [ ] Commit mode conversion.

### Task 8: Verify deployment setup and document operations

**Files:**
- Modify: `README.md`
- Modify: `vercel.json` only if routing configuration requires it.
- Create: `tests/api/security-regression.test.js`

- [ ] Add regression tests for missing secrets, SQL parameterization boundaries, CORS/origin rejection, CSRF failure, session expiration, reset token reuse, and attempt ownership/deadline.
- [ ] Run full test suite and production build.
- [ ] Verify local Vercel Functions and browser click-through when test Neon/email configuration exists; record every auth/practice/exam interaction and console result.
- [ ] Document Vercel secret setup, Neon credential rotation, migration command, Resend setup, local dev, and deployment rollback steps.
- [ ] Commit final verification/docs.

## Spec coverage check

- Auth endpoints and secure session/CSRF/rate-limiting: Tasks 3–4.
- Email reset and verification behavior: Task 4.
- Neon schema/migrations and secret boundary: Tasks 1–2, 8.
- Server-side exam bank, ownership, timing, scoring, persistence: Task 5.
- Practice and responsive accessible UI states: Tasks 6–7.
- Required automated and browser verification: Tasks 1–8.
- Production access, rotated Neon secret, Resend setup, deployment credentials remain environment prerequisites, not values committed to the repository.
