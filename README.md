# TechQuiz

## Local development

1. Install Node.js dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill server-only values. Never add a `VITE_` prefix to `DATABASE_URL`.
3. Use a dedicated development Neon database and run `npm run db:migrate` only after confirming `DATABASE_URL` points to that database.
4. Start Vite with `npm run dev`; Vercel Functions require `vercel dev` to serve `/api` locally.
5. Run `npm test` and `npm run build`.

## Vercel setup

- Rotate any exposed Neon password in Neon Console before configuring a replacement.
- Set `DATABASE_URL` as a server-only Vercel environment secret. Do not use a `VITE_` variable.
- Configure `APP_ORIGIN` to the deployed application origin.
- Configure `RESEND_API_KEY` and `EMAIL_FROM` only after verifying sender identity. Registration and password-reset email flows return an operational error without email setup.
- Configure secrets per environment, deploy API and frontend together, then run `npm run db:migrate` from an authorized environment pointed at the intended Neon branch.
- Never run migrations against production without a verified backup/restore path and explicit target confirmation.

## Database changes

Migrations under `migrations/` are ordered SQL files. The migration runner records completed filenames in `schema_migrations`. Review and test each migration against an isolated database before production. Keep production credentials out of shell history, logs, chat, and source control.

## Email setup

Create a Resend API key, verify a sender domain, then set `RESEND_API_KEY`, `EMAIL_FROM`, and `APP_ORIGIN` as server environment variables. Test verification and reset links using a non-production account first.
