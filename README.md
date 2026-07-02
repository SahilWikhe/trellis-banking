# Trellis Banking MVP

Trellis is a responsive banking demonstration for trade businesses. It combines an original public marketing site with passwordless authentication, Column sandbox entity/account creation, incoming funding simulations, outgoing ACH, internal book transfers, transaction tracking, webhook processing, and admin demo controls.

## Requirements

- Node.js 22+
- Docker Desktop, or PostgreSQL 16+
- A Column sandbox API key beginning with `test_`
- A publicly reachable HTTPS URL for Column webhooks during end-to-end testing

## Local setup

1. Copy `.env.example` to `.env` and set `AUTH_SECRET`, `COLUMN_API_KEY`, and `COLUMN_WEBHOOK_SECRET`.
2. Start PostgreSQL and the local email inbox with `docker compose up postgres mailpit -d`.
3. Install dependencies with `npm install`.
4. Apply migrations with `npm run db:deploy`.
5. Optionally run `npm run db:seed` to create the Trellis operating account in Column. Add the printed account ID to `TRELLIS_OPERATING_ACCOUNT_ID`.
6. Start the app with `npm run dev`.
7. Open `http://localhost:3000`. Magic-link emails appear at `http://localhost:8025`.

## Column configuration

Create a Column webhook pointing to `https://YOUR_HOST/api/webhooks/column` and configure the same signing secret in `COLUMN_WEBHOOK_SECRET`. The webhook handler rejects unsigned requests, stores raw events, deduplicates event IDs, synchronizes transfers and account balances, and creates in-app notifications.

The onboarding form sends EIN, SSN, and date of birth directly to Column over the server-side API. Trellis stores only the EIN last four digits and the owner's display name. Column credentials are never exposed to the browser.

## Docker deployment

Set all values in `.env`, then run:

```bash
docker compose up --build
```

The app runs database migrations before startup and exposes `/api/health` for container health checks. Replace the bundled PostgreSQL and Mailpit services with managed equivalents by changing `DATABASE_URL` and SMTP variables.

## Verification

```bash
npm test
npm run lint
npm run build
npm run test:e2e
```

The regression system is split into fast unit/component tests, isolated Postgres integration tests, deterministic browser tests backed by a local Column-compatible server, and optional live Column contracts:

```bash
npm run test:unit
npm run test:integration
npm run test:coverage
npm run test:all
RUN_COLUMN_CONTRACT_TESTS=1 npm run test:column
```

`test:coverage` enforces 85% line, statement, function, and branch coverage. Integration and browser tests use `trellis_test`, never the development database. Browser runs also capture landing-page and dashboard visuals at desktop and mobile sizes in `test-results`. `test:all` requires `TEST_DATABASE_URL` and `SHADOW_DATABASE_URL`. GitHub Actions runs the deterministic suite on every push and pull request; live Column tests only run through the protected manual workflow.

Column sandbox integration tests require a valid key and are exercised through the demo center. Use `Review` or `Denied` as the sandbox business name outcome, and use R01, R02, R08, or R29 in the ACH form to demonstrate returns.

## Important limitation

This project is a technical product proof, not a compliance-ready financial product. It does not move real funds. Production launch requires an approved sponsor-bank relationship, KYC/KYB and BSA/AML programs, operational controls, legal disclosures, and Column production access.
