# TechQuiz backend and exam design

## Confirmed goals

- Add real accounts, not browser-only identities.
- Rename Kuis teknologi and Tebak istilah as practice modes.
- Make Logika algoritma a timed, server-scored exam.
- User-selected exam rules: 25 questions, 30 minutes, pass at 70/100, repeat attempts allowed, every attempt recorded.
- User selected Neon PostgreSQL and approved a single Vercel deployment containing the Vite frontend and Vercel Functions.
- Account scope: registration, login, logout, and password reset by email.

## Current project constraints

The repository currently contains a client-only React/Vite application. Quiz banks and correct answers live in `src/App.jsx`; scores live in `localStorage`. No API functions, database schema, authentication, email provider, or API contract exist. Vercel CLI currently reports that the configured account is not authorized. A Neon connection string was exposed in chat and must be treated as compromised; rotate its database credential before placing a replacement in Vercel environment secrets. Never place database credentials in Vite client variables or source control.

## Architecture

Keep the Vite app and add same-origin Vercel Functions under `api/`. Functions are the only layer allowed to access Neon through a server-only `DATABASE_URL`. Use PostgreSQL migrations checked into the repository and apply them explicitly to the intended Neon database. Do not connect to Neon or apply schema changes until the owner has rotated credentials and configured an authorized deployment environment.

Use server-side sessions represented by opaque random tokens in `HttpOnly`, `Secure` in production, `SameSite=Lax` cookies. Persist only a cryptographic hash of each token. Enforce expiry and revoke sessions at logout. Protect cookie-authenticated state-changing requests against CSRF with same-origin validation and a CSRF token. Hash passwords with a maintained password-hashing library using its recommended parameters. Validate and normalize email, validate all request bodies, use parameterized SQL, avoid account-enumeration responses for login/reset, and rate-limit registration, login, and reset requests. Do not log credentials, reset tokens, session tokens, or database URLs.

Password reset uses single-use, expiring, randomly generated tokens stored only as hashes. Deliver links through a transactional email provider configured by server-side secrets. The provider is not selected yet; implementation must not silently invent credentials or pretend delivery works without configuration. When email configuration is absent, return a safe operational error and document required setup.

## API responsibilities

- `POST /api/auth/register`: create a user and session after validation.
- `POST /api/auth/login`: verify password and establish session.
- `POST /api/auth/logout`: revoke current session and clear cookie.
- `GET /api/auth/session`: return the authenticated user's public profile or unauthenticated state.
- `POST /api/auth/password/forgot`: always return a generic response; send a reset message only for eligible accounts.
- `POST /api/auth/password/reset`: consume a valid reset token once, update password, and revoke prior sessions.
- Exam endpoints create an attempt, return its question text/options without answers, accept one answer per question, and finalize/return the authoritative score. Every operation checks authenticated ownership, attempt status, deadline, and question bounds.

Practice remains playable without an account and keeps current local-only practice scores. UI labels must identify these as practice/local data, not account-backed records.

## Exam invariants

- The browser never receives correct answers or explanations before submission. Move exam question bank and scoring authority into server code; do not import exam answers into the client bundle.
- An authenticated user owns every attempt. Attempts have immutable start time, fixed deadline 30 minutes after start, and terminal status. Repeated submissions cannot change a finalized result.
- Select 25 questions server-side from the algorithm bank. Store the selected question IDs/order with the attempt so reloads do not change the exam.
- Accept one answer per question, reject answers after deadline or finalization, and derive score from server-held answer keys. Score is 0–100, with pass threshold 70.
- Persist every completed or timed-out attempt, including score, correct count, elapsed time, and completion status. Do not trust client-submitted score, duration, or pass status.
- Provide clear start confirmation, remaining-time state, submit/timeout flow, and result view. During exam, do not show correctness feedback, hints, or explanations. Practice modes retain immediate feedback and replay behavior.

## Data model

Use migrations for `users`, `sessions`, `password_reset_tokens`, and `exam_attempts`; add an attempt-answer table or JSON representation only after choosing constraints that guarantee one answer per question and safe reload behavior. Store password hashes, token hashes, timestamps, question IDs and user answers. Add uniqueness and foreign-key constraints for email, token identifiers, ownership, and attempt-question answers. Store no raw secrets or reset/session tokens.

## Frontend behavior

Add login/register/reset forms with visible labels, validation, pending state, actionable errors, and keyboard support. Show account/session state in navigation and allow logout. Gate exam start behind login with a clear route to login. The two practice cards become labeled latihan; algorithm card becomes ujian. Keep mobile layouts and focus states consistent with current UI. Failed API requests must produce a visible error and retry path; loading and unauthenticated states must be explicit.

## Configuration and deployment

Required server-side configuration: `DATABASE_URL`, session signing/randomness secret if needed by the selected implementation, and email-provider credentials/from-address. Client configuration may contain only a public API origin if required, never Neon credentials. Document local development, migrations, environment setup, and deployment. Do not claim production readiness until Vercel authorization, Neon credential rotation, email delivery configuration, migration execution, and end-to-end verification are confirmed.

## Verification

- Unit tests for password/token utilities, input validation, scoring, deadline checks, answer uniqueness, and terminal attempt state.
- API tests for registration/login/logout/session, password reset single-use behavior, unauthorized access, ownership isolation, CSRF, rate limits, malformed payloads, and database errors.
- Exam tests prove the client response omits answer keys, score cannot be forged, attempts persist, timeout finalizes correctly, and duplicate/final submissions cannot mutate results.
- Run production build and tests. Verify practice flows, auth states, exam start/answer/submit/timeout/reload, and responsive keyboard interaction in browser when credentials and a configured test environment are available.

## Decisions still required before production setup

- Transactional email provider and verified sender identity.
- Vercel team/project access and environment configuration.
- Rotated Neon credential stored in Vercel secrets, never shared in chat.
- Whether registration requires email verification. Default proposal: require verification before exam access if the chosen email provider is configured; practice remains public.

