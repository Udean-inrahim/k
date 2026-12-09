# TechQuiz

## Local development

1. Install Node.js dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and configure server-only Firebase Admin and Neon values. Firebase web config is already in `src/lib/firebase.js`. Never add a `VITE_` prefix to server secrets.
3. Use a dedicated development Neon database and run `npm run db:migrate` only after confirming `DATABASE_URL` points to that database.
4. Start Vite with `npm run dev`; Vercel Functions require `vercel dev` to serve `/api` locally.
5. Run `npm test` and `npm run build`.

## Vercel setup

- Rotate any exposed Neon password in Neon Console before configuring a replacement.
- Set `DATABASE_URL` as a server-only Vercel environment secret. Do not use a `VITE_` variable.
- Create a dedicated Firebase project, enable Email/Password authentication, and add local and production app domains under Authorized domains.
- Firebase web config is defined in `src/lib/firebase.js`. These values are public Firebase client config, not database credentials.
- Set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` as server-only Vercel secrets for Firebase Admin token verification.
- Configure Firebase email verification and password reset templates. Resend is not used for auth.
- To create local Admin credentials: Firebase Console → Project settings → Service accounts → Generate new private key. Keep downloaded JSON private. Copy its `project_id`, `client_email`, and `private_key` into `.env.local` as `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`. For `.env.local`, keep the private key on one line and preserve `\n` separators inside its value. Do not upload or commit downloaded JSON.
- Configure secrets per environment, deploy API and frontend together, then run `npm run db:migrate` from an authorized environment pointed at the intended Neon branch.
- Never run migrations against production without a verified backup/restore path and explicit target confirmation.

## Database changes

Migrations under `migrations/` are ordered SQL files. The migration runner records completed filenames in `schema_migrations`. Review and test each migration against an isolated database before production. Keep production credentials out of shell history, logs, chat, and source control.

## Firebase authentication

Registration, login, email verification, and password reset use Firebase Authentication. The API verifies ID tokens server-side and maps Firebase UIDs to new Neon user IDs. Existing Neon auth accounts are not linked, even when their email matches. Do not deploy or apply `003_firebase_identity.sql` until it has been reviewed against an isolated database and the target has rotated credentials and a verified backup/restore path.
