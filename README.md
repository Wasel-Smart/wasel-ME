# Wasel web app

Next.js 16 + Payload 4 (Postgres) monolith that serves the Wasel rider/driver
web experience and its JSON API (`/api/wasel/*`), plus the Payload admin
panel at `/admin`.

## Features

- Ride sharing: post trips, book seats, cancel trips/bookings, driver dashboard
- Bus booking: departures, seat selection, tickets
- Package courier network: send requests and courier acceptance
- Wallet: top-ups and transaction history (bookkeeping only; no payment provider is wired)
- Notifications: bilingual (EN/AR) in-app notification feed
- Profiles: allowlisted self-service updates

## Local setup

Requirements: Node 24, npm, PostgreSQL 14+ running on `127.0.0.1:5432`.

1. Copy env vars (already generated on this machine):

   - `PAYLOAD_SECRET` — session/token signing secret
   - `DATABASE_URL` — `postgres://wasel:<password>@127.0.0.1:5432/wasel`

   They live in `.env.local` (gitignored). Docker Compose reads `.env`.

2. Create the `wasel` Postgres role and database (asks for the superuser
   password once; never stores it):

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\setup-db.ps1
   ```

3. Run the dev server:

   ```powershell
   npm run dev
   ```

   Open http://localhost:3000 (app) or http://localhost:3000/admin (CMS).

## Commands

| Command                             | Purpose                                                                                                        |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                       | dev server on port 3000                                                                                        |
| `npm run typecheck`                 | `tsc --noEmit`; CI fails on type errors                                                                        |
| `npm test`                          | unit tests (validation, rate limiting); integration tests are skipped here                                     |
| `npm run test:int`                  | integration tests against a real Postgres (needs `TEST_DATABASE_URL`, which must equal `DATABASE_URL`; database name must contain `test`) |
| `npm run test:e2e`                  | browser smoke tests against an already-running production server (set `PLAYWRIGHT_BASE_URL`)                   |
| `npm run build`                     | production build (`output: standalone`)                                                                        |
| `npm run start`                     | serve the production build                                                                                     |
| `npm run payload -- migrate`        | apply committed migrations                                                                                     |
| `npm run payload -- migrate:create` | generate a migration after schema changes                                                                      |

## Deployment

- `Dockerfile` builds a standalone image; `docker-compose.yml` runs it with a
  Postgres 17 container. Provide `POSTGRES_PASSWORD`, `PAYLOAD_SECRET`, a public
  `WASEL_SITE_URL` using HTTPS, `RESEND_API_KEY`, and `EMAIL_FROM_ADDRESS`.
- After migrations, create the first admin once with `ADMIN_EMAIL` and a strong
  `ADMIN_PASSWORD` in the deployment secret store, then run
  `docker compose --profile admin-bootstrap run --rm admin-bootstrap`. This command
  is opt-in and exits without changing accounts when an admin already exists.
- CI (`.github/workflows/ci.yml`) runs type-checking, unit tests, PostgreSQL migrations,
  database-backed integration tests, a production build, and Playwright browser smoke tests
  on every push and pull request. Its PostgreSQL database is explicitly named `wasel_test`.

## Operations

- Route failures log one JSON line (`route`, `action`, `message`) via
  `logRouteError`; ship stdout to your log drain.
- Signup/login are rate limited per IP (20/10 min) and per IP+email
  (5/10 min) by `src/lib/rate-limit.ts`; limits reset on redeploy.
- Schema changes must ship as Payload migrations; generate then commit them.
- Real payments are not integrated. Keep `WALLET_CHARGE_ENABLED=0` and `WALLET_DEMO_TOPUP=0`; do not accept or charge real money until a provider, signed webhook, idempotency verification, and reconciliation flow are implemented and tested.
- Optional Redis-backed shared auth limits require both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`; if either is unavailable, the process-local limiter is used.
- The Payload MCP plugin is only enabled when `ENABLE_MCP=1` (always on inside Figma Make).
- Per-IP rate limits only apply when `TRUST_PROXY=1`, which uses the right-most `X-Forwarded-For` entry. Set it only
  behind exactly one reverse proxy that appends the real client address; otherwise only the per-account limits apply.
- Sign-up sends a verification e-mail and sign-in is refused until the link (`/api/wasel/auth?action=verify`) is opened.
  Password reset links open `/reset-password`. Production requires `RESEND_API_KEY`, a verified
  `EMAIL_FROM_ADDRESS`, and the public HTTPS `WASEL_SITE_URL`; the app fails closed if the URL is missing or non-HTTPS.
- The container runs as the non-root `node` user and has a healthcheck. Apply migrations
  with the `migrate` compose service (it runs automatically before `app`; or `docker compose run --rm migrate`).
  The app image itself never creates or migrates the schema.
