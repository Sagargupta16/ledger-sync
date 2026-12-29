# CLAUDE.md

> Stacks on the workspace root `CLAUDE.md`, which loads by itself. Only what the code does not show.

Ledger Sync is a self-hosted, multi-user personal finance app (Python FastAPI backend, React TypeScript frontend) that imports bank statements, Money Manager backups and CAS statements. The repo is public.

## Run and check

```
pnpm run setup
pnpm run dev          # backend :8000, frontend :5173, Swagger at :8000/docs (development only)
pnpm run lint
pnpm run type-check
```

Before a PR: lint, type-check and the tests for what you touched. CI runs the full backend and frontend suites, so do not run those here (`pnpm run check` includes them).

## Deployment

| Service | Platform | URL |
|---------|----------|-----|
| Frontend | GitHub Pages | `sagargupta.online/ledger-sync/` |
| Backend | Vercel (serverless), project `ledger-sync-api` | `ledger-sync-api.vercel.app` |
| Database | Neon PostgreSQL, PgBouncer pooler (Vercel integration) | - |

- Vercel deploys the backend from Git on `main` by itself, outside CI's `migrate` and Pages jobs, so new code can go live before its migration has run.
- A release bump changes the root and `frontend/` `package.json`, `backend/pyproject.toml`, `backend/uv.lock`, `backend/src/ledger_sync/__init__.py`, `backend/src/ledger_sync/api/README.md` and `CHANGELOG.md`; then grep for the old version string. `/health` reports `__version__`: CI fails when it differs from `frontend/package.json`, and the Pages deploy waits up to ten minutes for the live backend to report that version, else publishes nothing. Versions are bumped by hand here: release-please was tried in June 2026 and removed the next day, so do not propose it.
- `backend/ledger_sync.db` is the local dev database. It holds real personal data: read-only SQL, never commit it or anything derived from it, and report shares and counts rather than balances or full account names. Production is Neon and its values differ, so a local read is not a production fact.

Full procedure: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Gotchas

- `uv run alembic downgrade -1` works only on revisions with a real reversal. The rest are marked `@irreversible` (`db/migrations/safety.py`) and raise `CommandError` before anything is applied; [`docs/DATABASE.md`](docs/DATABASE.md) has the backup and forward-repair procedures.
- Git worktrees never go under `frontend/`: a nested one gives typescript-eslint two tsconfig roots and the pre-commit hook then fails repo-wide with no real lint problem.
- `graphify-out/` (gitignored) holds a code graph built 2026-09-10, well behind the current code (checked 2026-12-29). Use it only when he asks for `/graphify`, and verify against source.

## Project Skills

The repo's atlas, craft and task skills were removed on 2026-07-03; recover them from git at `594f102^`. `.claude/skills/` now holds only the vendor `fastapi` skill.

## Rules here

- **Finance math is agreed before it is coded.** Every tax, TDS, bonus, RSU, salary and projection formula and its owner function is in [docs/CALCULATIONS.md](docs/CALCULATIONS.md). Read it first, write any changed formula in plain text with a worked example for Sagar's sign-off before touching code, and never recompute salaried income that was actually received. Coding first has produced wrong TDS schedules.
- **Tax rules**: comparisons, break-even, previous-year values and effective-rate charts use each regime's own rules (`getStandardDeduction(fy, regime)` defaults to the new one). The UI states income basis, deductions, fiscal-year rules and any latest-known fallback.
- **Lifecycle state is named, not inferred.** Before adding a flag, a nullable that means "not yet", or an `isX || isY` check, look the lifecycle up in [docs/STATE_MACHINES.md](docs/STATE_MACHINES.md); its Conventions section is the rule.
- **All queries are user-scoped** (filter by `user_id`, never expose another user's data). The single exception is the admin stats (`core/admin_stats.py`, `admin_users.py`, `admin_app.py`; admins only): counts, sums and masked account emails, never a transaction, amount, name or full email.
- **New tables need an Alembic migration**, and a user-owned one also needs a row-level security policy, or CI fails ([`backend.md`](.claude/rules/backend.md)).
- Nothing from the owner's own data goes into code: no account names, categories, merchant patterns or amounts. Derive them from the user's data or preferences.
- Ask before adding an npm or pip package. A transitive security fix goes in `constraint-dependencies` in `backend/pyproject.toml` or `overrides` in `frontend/pnpm-workspace.yaml`, not in a direct dependency.
- Keep components and modules under 200 lines and extract past 250; one component per file (small styled wrappers may share it). No `console.log` in committed code.
- Backend errors are `HTTPException` with a proper status, never a raw 500. Data-driven protected pages show `PageErrorState` with retry before any empty or zero-value state.
- When he asks for tests: pytest for `core/` logic and API integration; in the frontend test hooks and utilities, not render-only component tests.

## Area rules (`.claude/rules/`)

Each loads when a session touches a file matching its `paths:`. When a question needs one before any matching file is open, read it directly.

- [`backend.md`](.claude/rules/backend.md): backend contracts (auth, imports, analytics, security, row-level security, idempotency) and how to add an endpoint or model.
- [`frontend.md`](.claude/rules/frontend.md): session, PWA, iOS and mobile patterns, toolchain gotchas, how to add a page, hook or store.
- [`frontend-ui.md`](.claude/rules/frontend-ui.md): design system (colors, charts, tables, money, filters, themes, mobile).
- [`shared-patterns.md`](.claude/rules/shared-patterns.md): auth flow, upload pipeline, aggregation, capital losses, state machines, goals.
- [`ai-chat.md`](.claude/rules/ai-chat.md): AI chat modes, funding, tool calling, usage accounting.
- [`deployment.md`](.claude/rules/deployment.md): deploy and CI mechanics, Vercel, Neon, secrets and variables.
