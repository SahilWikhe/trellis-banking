# CLAUDE.md — Trellis Banking

Guidance for any AI agent (Cowork, Claude Code, etc.) or human helping a new coworker
set up and run this project. Read this before running setup commands.

## What this project is

Trellis Banking is a Next.js 16 app (React 19, TypeScript) demonstrating business banking
on top of the **Column sandbox API**: passwordless magic-link auth, entity/account creation,
incoming funding simulations, outgoing ACH, internal book transfers, transaction tracking,
webhook processing, and admin demo controls. Data lives in PostgreSQL via Prisma. A local
Mailpit inbox captures magic-link emails during development.

This is a technical proof, not a compliance-ready product. It never moves real funds.

## Prerequisites

- **Node.js 22+** and npm.
- **Docker Desktop** (provides PostgreSQL 16 and Mailpit via `docker-compose.yml`).
- A **Column sandbox API key** that begins with `test_`. Each coworker creates their own from
  the Column dashboard (sandbox → API keys). The key is never committed — `.env` is gitignored.

### Getting the tools on macOS (Apple Silicon)

If `brew` is missing, install Homebrew first, then follow the printed "Next steps" to add it
to your PATH:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

If `docker` is missing:

```bash
brew install --cask docker
open -a Docker   # launch once; wait for the whale icon in the menu bar to stop animating
```

**Known gotcha — Rosetta:** on first launch Docker Desktop may show
"Rosetta installation failed." This project's images (`postgres:16-alpine`, `axllent/mailpit`)
have native Apple Silicon builds, so Rosetta is not needed. Click **Disable Rosetta**, then
finish setup with recommended settings. Verify the engine is up with `docker info`.

## Environment configuration (`.env`)

Copy `.env.example` to `.env`, then fill in the values that matter. The critical one — and the
most common mistake — is the Column key placeholder:

```
COLUMN_API_KEY="test_replace_me"   # <-- replace with your own test_ sandbox key
```

`lib/column.ts` hard-requires a key starting with `test_` and throws a 503 otherwise. Generate
the other secrets locally:

- `AUTH_SECRET` — `openssl rand -base64 32`
- `COLUMN_WEBHOOK_SECRET` — `openssl rand -hex 32` (must match the secret configured on the
  Column webhook when doing end-to-end webhook testing)
- `ADMIN_EMAILS` — set to the coworker's email so they get admin access and receive the seed
  account. The database/SMTP defaults already match `docker-compose.yml`; leave them as-is.

`TRELLIS_OPERATING_ACCOUNT_ID` starts empty and is filled in after seeding (see below).

## Setup steps

Run from the repo root. The `scripts/setup.sh` bootstrap performs the automatable parts; the
manual sequence is:

```bash
docker compose up postgres mailpit -d   # start Postgres + Mailpit (Docker must be running)
npm install                             # install dependencies
npm run db:deploy                       # apply Prisma migrations to the empty database (REQUIRED)
npm run db:seed                         # optional: create the Column operating account
npm run dev                             # start the app at http://localhost:3000
```

### What the db commands do

- `npm run db:deploy` runs `prisma migrate deploy`. The fresh Postgres container has no tables;
  this creates them (users, businesses, accounts, transfers, webhooks, notifications). Without
  it the app boots but every query fails. **Required.**
- `npm run db:seed` runs `prisma/seed.ts`, which creates the "Trellis Operating Company" entity
  and its bank account in the Column sandbox (a real sandbox API call — also a good validity
  check on your key). It prints a line like `Set TRELLIS_OPERATING_ACCOUNT_ID=bacc_...`. Copy
  that value into `TRELLIS_OPERATING_ACCOUNT_ID` in `.env`, then restart `npm run dev`. The seed
  is idempotent — re-running reports the existing account instead of duplicating it. **Optional**,
  but demo money-movement features depend on the operating account.

## Running and using the app

- App: `http://localhost:3000`
- Magic-link login emails: `http://localhost:8025` (Mailpit) — nothing is sent to real inboxes.
- Health check: `http://localhost:3000/api/health`
- The email in `ADMIN_EMAILS` gets admin/demo-center access.

## Verification / tests

```bash
npm run lint
npm test              # fast unit/component tests
npm run test:e2e      # Playwright, backed by a local Column-compatible server
npm run build
```

Integration and browser tests use the `trellis_test` database, never development data. Live
Column contract tests are opt-in: `RUN_COLUMN_CONTRACT_TESTS=1 npm run test:column`.

## Common issues

- `zsh: command not found: docker` / `brew` → not installed or not on PATH; see the install
  section above.
- Column calls return 503 "sandbox key beginning with test_ is required" → `COLUMN_API_KEY` in
  `.env` is still the placeholder or doesn't start with `test_`.
- App runs but pages error on data → migrations weren't applied; run `npm run db:deploy`.
- Docker "Rosetta installation failed" → click **Disable Rosetta**; not needed here.
- Note for Cowork/sandboxed agents: cloning directly into a mounted folder can fail on git's
  file locks — clone to a local path first, then copy the files into the target folder.
