# ReplayForge

A backend service for capturing real HTTP traffic through a reverse proxy, then replaying that traffic against a target backend and generating a structured diff report — a self-contained version of the traffic-replay/regression-testing pattern used internally at companies like GitHub (Scientist) and Twitter (Diffy).

**Live API:** https://replay-forge.onrender.com
(Free-tier hosting — the service spins down after 15 minutes of inactivity and takes 30-60 seconds to wake up on the first request after idle.)

## The Problem This Solves

When a backend team ships a new version of a service, there's usually no automated way to know whether real-world traffic patterns will break in production. Manual QA misses edge cases that live traffic naturally exercises. ReplayForge captures real requests as they pass through a proxy, stores them, and lets you replay that exact traffic against a different backend (a new version, a staging environment, etc.) and see precisely what changed — status codes, response bodies, latency.

## Architecture Decision: Modular Monolith, Not Microservices

The original scope for this project called for seven independent microservices (API Gateway, Auth, Capture, Replay, Comparison, AI Analysis, Notifications), each with its own Dockerfile, database access, and deployment pipeline.

That was deliberately cut down to a single modular monolith.

The reasoning: microservices are justified by independent scaling needs, independent deploy cadences, or team ownership boundaries. None of those apply to a single-developer project. Splitting this into seven services would have meant more infrastructure ceremony (service discovery, inter-service auth, seven sets of Docker configs) without any of the benefits microservices actually exist to provide — and it would have made the project harder to finish and harder to defend in an interview, since "why microservices here?" has no good answer for a project like this.

Instead, each domain (auth, projects, capture, replay, comparison, dashboard) is implemented as an isolated module inside one Express application — its own controller, service, and repository layer, with no module reaching into another module's repository directly. This means any module could be extracted into its own service later without a rewrite, which is the same boundary discipline microservices require, just without paying the operational cost before it's needed.

This project intentionally does not include a frontend. The scope is backend engineering — API design, data modeling, async processing, and system design tradeoffs — and every endpoint below is directly testable via any HTTP client (Thunder Client, Postman, curl).

## Tech Stack

**Runtime:** Node.js, Express, TypeScript

**Database:** PostgreSQL via Prisma ORM (v7.8.0), hosted on Neon (free tier) in production. Prisma 7 changed the client generation model significantly:
- The client generates as plain TypeScript source into `src/generated/prisma` rather than into `node_modules/@prisma/client`.
- It requires an explicit driver adapter (`@prisma/adapter-pg`) passed to the `PrismaClient` constructor rather than an auto-selected query engine binary.
- By default it emits ESM-flavored output (`import.meta.url`), which breaks at runtime in a CommonJS project. This is fixed by setting `moduleFormat = "cjs"` explicitly in the generator block.

These aren't obscure edge cases — they were all hit and fixed during this build, and each is a legitimate "explain a real debugging story" talking point.

**Cache/Queue backend:** Redis, hosted on Upstash (free tier) in production.

**Async job processing:** BullMQ. The replay engine is the one piece of this system that has a genuine distributed-systems shape — replaying traffic against a target backend is I/O-bound, can fail transiently, and shouldn't block the HTTP response. A `POST /replay/:requestId` call enqueues a job and returns `202 Accepted` immediately; a worker (running in-process alongside the API in this build) picks up the job, executes the replay, runs the comparison, and persists the result. The worker is configured with `attempts: 3` and exponential backoff, and a concurrency cap of 5 to avoid overwhelming the target backend during replay.

**Validation:** Zod, applied at the controller boundary before anything reaches a service.

**Auth:** JWT access tokens (15 min expiry) + refresh tokens (7 day expiry, rotated on use), bcrypt for password hashing. No separate refresh-token table with revocation tracking in this build — a legitimate v2 addition (a Redis-backed denylist or a dedicated table), noted here rather than half-implemented.

**Logging:** Pino, structured JSON logs.

**Local infra:** Docker Compose for Postgres and Redis during development.

**Deployment:** Render (API hosting, free tier), Neon (Postgres, free tier), Upstash (Redis, free tier) — no paid services anywhere in this stack.

## Architecture Pattern

Every module follows: **Controller → Service → Repository**

- **Controller** — parses/validates input (Zod), calls the service, maps the result to an HTTP response. No business logic.
- **Service** — business logic and orchestration. Never touches Prisma directly.
- **Repository** — the only layer that talks to Prisma. No business logic.

Dependency wiring is manual constructor injection (repository → service → controller, instantiated once at the bottom of each module's `routes.ts`) rather than a DI framework — appropriately sized for this codebase's scope.

Ownership checks (a user can only access their own projects/captures/replays) are enforced at the repository query level (`WHERE userId = ? AND id = ?`), not bolted on afterward in a controller — this is what prevents one user from accessing another user's data by guessing a UUID. The same check is repeated explicitly across projects, capture, and dashboard modules rather than abstracted into a shared utility; for this scope, explicit repetition is more readable than a premature abstraction.

## Database Schema

- `User` — auth identity
- `Project` — a target backend to capture/replay against (name, targetUrl, headers)
- `CapturedRequest` — a single proxied request/response pair (method, path, headers, body, status, response, latency)
- `ReplayResult` — the outcome of replaying a `CapturedRequest` against a target, including the generated `diffReport`

## API Reference

**Auth** (`/auth`)
- `POST /auth/register` — create account, returns token pair
- `POST /auth/login` — returns token pair
- `POST /auth/refresh` — exchanges a refresh token for a new pair (rotates the refresh token)

**Projects** (`/projects`, auth required)
- `POST /projects` — create a project
- `GET /projects` — list your projects
- `GET /projects/:id` — get one project

**Capture** (`/capture`, auth required)
- `ALL /capture/:projectId/*` — transparent reverse proxy; forwards the request to the project's `targetUrl`, records it, returns the real response
- `GET /capture/:projectId/requests` — list captured requests for a project

**Replay** (`/replay`, auth required)
- `POST /replay/:requestId` — enqueue a replay of a captured request against a given `targetUrl`; returns `202` with a pending result
- `GET /replay/:requestId/results` — list replay results (and diff reports) for a captured request

**Dashboard** (`/dashboard`, auth required)
- `GET /dashboard/:projectId/stats` — aggregate counts: total captured, total replays, success/failure counts, success rate, average replay latency
- `GET /dashboard/:projectId/captured` — recent captured requests
- `GET /dashboard/:projectId/replays` — recent replay results

All protected routes expect `Authorization: Bearer <accessToken>`.

## Running Locally

**1. Start Postgres and Redis:**

```
docker compose up -d
```

**2. Install dependencies:**

```
npm install
```

`postinstall` automatically runs `prisma generate` after install, so the client is always regenerated fresh.

**3. Set up environment variables** — copy `.env.example` to `.env` and fill in values (a working local default is provided for `DATABASE_URL` and `REDIS_URL` matching the Docker Compose config).

**4. Run migrations:**

```
npx prisma migrate dev
```

**5. Start the server (API + in-process replay worker):**

```
npm run dev
```

The server starts on `http://localhost:4000`. `GET /health` confirms it's up.

**To run the production build locally** (recommended before deploying any change):

```
npm run build
npm run start
```

## Deployment

**Database — Neon (free Postgres):** create a project, copy the connection string as `DATABASE_URL`.

**Redis — Upstash (free tier):** create a database, copy the `rediss://` connection string as `REDIS_URL`.

**API — Render (free tier):**
- Build command: `npm install && npm run build`
- Start command: `npm run start`
- Environment variables: `DATABASE_URL`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `NODE_ENV=production`

Important: when pasting connection strings into Render's environment variable fields, paste the raw value only — no surrounding quote marks. A `.env` file expects quoted strings (`REDIS_URL="rediss://..."`) and `dotenv` strips them automatically; Render's dashboard does not, so a pasted quote becomes a literal character in the value and breaks the connection.

**Run migrations against production once, from your local machine:**

```
npx prisma migrate deploy
```

(`migrate deploy`, not `migrate dev` — it applies existing migrations without prompting or generating new ones.)

## What's Deferred, and Why

These were part of the original scope and are intentionally not implemented, rather than implemented poorly under time pressure:

- **AI-assisted failure analysis** — the natural next module once replay/comparison data exists to analyze. Would call an LLM API with a captured diff report and ask it to explain likely root causes. Deferred because it's additive on top of a working core, not a dependency of it.
- **Notifications (Slack/Discord/email on replay failure or regression)** — a straightforward webhook call triggered from the worker's `failed` event handler, which already exists and already has the right hook point.
- **Prometheus/Grafana observability** — would monitor queue depth, replay success rate over time, and API latency. The system is already structured to support this (BullMQ exposes queue metrics natively), just not wired up.
- **Load testing at scale (batch replay of 100/1,000/10,000 requests)** — mechanically this is "call the existing replay enqueue path in a loop with a concurrency cap," since the queue and worker already handle arbitrary volume. Deferred as a UI/reporting concern layered on infrastructure that already exists.
- **Version A/B comparison** — a workflow wrapper around two replay jobs plus the existing comparator, not new core functionality.
- **Frontend** — out of scope by design; this project's focus is backend architecture and system design.

The through-line: every deferred feature builds on top of modules that are done, rather than being a missing dependency. Auth, projects, capture, replay, and comparison form a complete, working core loop, deployed and live.

## Known Tradeoffs

- Refresh tokens are stateless JWTs with no server-side revocation list. Acceptable for this scope; a production system would track them (Redis denylist or DB table) to support logout-everywhere and token theft response.
- The replay worker runs in-process with the API server rather than as an independently deployable process. The queue/worker separation via BullMQ means this is a configuration change, not a rewrite, when independent scaling is actually needed.
- No RBAC — single implicit role per user. Added if multi-tenant admin features become necessary.
- Free-tier hosting means cold starts (Render spins down after 15 minutes idle) and connection limits (Neon/Upstash free tiers cap concurrent connections) — acceptable for a portfolio project, not representative of production scaling behavior.
