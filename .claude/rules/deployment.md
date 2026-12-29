---
paths:
  - ".github/**"
  - "backend/vercel.json"
  - "backend/api/**"
  - "backend/pyproject.toml"
  - "backend/uv.lock"
  - "backend/alembic.ini"
  - "backend/src/ledger_sync/config/**"
  - "backend/src/ledger_sync/db/migrations/**"
  - "backend/src/ledger_sync/db/_models/**"
  - "backend/src/ledger_sync/db/session.py"
  - "backend/src/ledger_sync/api/cas_upload.py"
  - "backend/src/ledger_sync/api/oauth*.py"
  - "backend/src/ledger_sync/api/push.py"
  - "frontend/vite.config.ts"
  - "docs/DEPLOYMENT.md"
  - "**/.env.example"
---

# Deployment and CI

Paths and links below are relative to the repo root. The host table is in `CLAUDE.md`; the procedure is in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Deploy

- **Frontend**: CI calls `deploy-frontend.yml` on `main`, after the five check jobs and the production `migrate` job. It builds with `GITHUB_PAGES=true` (Vite `base: '/ledger-sync/'`) and copies `index.html` to `404.html` for SPA routing. The repository variable `VITE_API_BASE_URL` points at the backend. Migrations use the repository secret `LEDGER_SYNC_DATABASE_URL`.
- **Backend**: Vercel's Git integration, outside that chain, so keep releases schema-compatible. Root directory is `backend` (a Vercel project setting), env vars are set in the Vercel dashboard, Neon is connected through Vercel's Neon integration (Storage tab). `vercel.json` routes everything to `api/index.py` (the ASGI app, no Mangum) and runs two daily crons behind `CRON_SECRET`.
- **Function size**: Vercel installs from `uv.lock` and builds a standard Python bundle up to 250 MB. A larger one is "optimized" and that bundle failed every request, so `casparser` and `pypdfium2` are the optional `cas` extra, which the Vercel install leaves out (about 229 MB). Read the `Bundle size` line of the build log after adding a dependency. CI and local installs take `--all-extras`. Hosted CAS import stays off until `api/cas_upload.py` has its own function.
- **Neon URL**: the pooler URL with `?sslmode=require`, and without `channel_binding=require` (PgBouncer does not support it).
- **OAuth**: register the redirect URI of each environment with that environment's own OAuth app; dev and prod do not share one. (GitHub allows up to 10 callback URLs per app, checked 2026-12-29.)
- **JWT secret** is generated in development. Production needs `LEDGER_SYNC_JWT_SECRET_KEY` (min 32 characters) or the app refuses to start.
- **New tables and Vercel**: Vercel can serve code before CI migrates, so new tables ship expand-only and import and reset paths guard with `has_table`.
- **Row-level security** is in the schema but inert: the app's role owns the tables. Policies apply only after the owner creates `ledger_sync_app` with SQL (never in the Neon Console, whose roles carry `BYPASSRLS`) and swaps the Vercel `LEDGER_SYNC_DATABASE_URL`, never the GitHub secret of that name. Steps and rollback: `docs/DEPLOYMENT.md` "Row-level security".
- **Sentry** is off unless `LEDGER_SYNC_SENTRY_DSN` is set in Vercel (`LEDGER_SYNC_SENTRY_TRACES_SAMPLE_RATE`, 0 to 1, default 0). Scrubbing lives in `core/observability.py`; keep it as strict as it is.

## CI (`.github/workflows/ci.yml`)

- No hosted result is implied by a local check.
- `frontend-pages-build` repeats the Pages build and checks that frontend and backend versions agree. `postgres-migrations` runs on a native PostgreSQL with pgvector, including `tests/integration/test_row_level_security.py`, which fails when a user-owned table has no policy and no exemption.
- `alembic check` passes because `migrations/env.py` filters only documented dialect noise by exact name.
- `migration-rehearsal` (same-repo PRs from people, never bots) runs the PR's migrations on a Neon branch cut from production, and is not a dependency of `migrate`. It passes with every real step skipped until the repository secret `NEON_API_KEY` and variable `NEON_PROJECT_ID` exist, and neither does (checked 2026-12-29). Optional variables: `NEON_DATABASE_NAME` (default `neondb`), `NEON_ROLE_NAME` (default `neondb_owner`).
- `keepalive.yml` is disabled on GitHub (checked 2026-12-29), so there is no keep-warm ping; only the two daily Vercel crons call the backend on a schedule.
