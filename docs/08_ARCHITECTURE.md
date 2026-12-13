# 08 — Technical architecture & stack

## AS-IS (based on user-provided README, not code audit)

Next.js 16 App Router, React 19, Tailwind 4, NextAuth v5 (Google/email-password, JWT), Drizzle ORM/Neon PostgreSQL, Gemini `gemini-2.5-flash` as described. Node.js 20+ baseline, confirm supported version. API `/api/generate-questions`, `/api/exams/[id]/submit`, retake/upload/results/auth routes; `lib/exam/`, `lib/db/`, `lib/rate-limit.ts`. Material extraction PDF/DOCX/PPTX <=10MB, text saved not original. Server deadlines, keys withheld, scoring on server, single finalization. Confirm all against code before reuse. No claim that existing bank metadata, tests or deployment are complete.

## TO-BE architecture

```mermaid
flowchart TD
  A[Student and Teacher browser] --> B[Next.js App Router UI]
  B --> C[Route handlers and server actions]
  C --> D[Auth + authorization + validation]
  D --> E[Adventure and Classroom services]
  D --> F[UjianKu Assessment adapter]
  E --> G[Drizzle / Neon PostgreSQL]
  F --> G
  E --> H[Persistent generation jobs]
  H --> I[Bounded worker or scheduled job runner]
  I --> J[Gemini structured generation]
  I --> K[Schema and quality validation]
  K --> G
```

Keep modular monolith. No Redis, WebSocket, Express, microservices, RAG vector DB or external workflow engine in P0 unless audit proves required. No separate game server. Client renders deterministic components; source generation and privileged queries server-only. Use server components for scoped reads where appropriate and client components for interactive map/player. Do not cache authenticated data globally; ensure tenant/user-aware keys or no-store.

| Layer | Proposed choice | Rationale |
|---|---|---|
| Web | Existing Next.js/React/TypeScript | Reuse and responsive UI |
| Styling | Tailwind 4, existing component library, accessible custom primitives | Original visual system |
| Motion | CSS/SVG first; optional existing motion lib | Low complexity |
| Auth | Existing Auth.js/NextAuth | Add database-backed role checks |
| DB | Neon PostgreSQL + Drizzle | Consistency, durable jobs |
| Validation | existing schema lib or Zod | Strict IO |
| AI | existing Gemini adapter, structured output | Reuse provider integration |
| Assets | original static SVG/CSS, bundled licensed fonts | No game engine |
| Testing | existing runner; Vitest/Playwright if absent and justified | Unit/integration/E2E |
| Hosting | existing Vercel-compatible deployment if verified | Avoid new infra by default |

### Proposed module layout (adapt actual repo)

```text
app/
  (public)/                    # landing if compatible
  learn/                       # personal & class student views
  teacher/                     # studio + classroom
  api/adventures/              # generation, revision, activate
  api/generations/             # job status/retry
  api/activities/              # session/start/submit
  api/classes/                 # membership, publication, progress
  api/internal/jobs/           # authenticated scheduler if needed
  exam/                        # preserve legacy routes
lib/
  adventure/                   # schemas, graph, services
  assessment/                  # adapter to lib/exam, mini-game scoring
  classroom/                   # membership and publishing
  progression/                 # evidence, recommendations, reward logic
  ai/                          # existing provider, prompt versions, pipeline
  jobs/                        # lease, transitions, retry
  authz/                       # object-level policies
  db/                          # Drizzle and migrations
components/eduhub/             # visual primitives, map/player/studio
public/eduhub/                 # original assets
```

## Generation job design

Durable DB job table with queued/running/validating/ready/failed/cancelled, stage, lease owner/token, lease expiry, heartbeat, attempts, next run time, idempotency key, sanitized error. Claim due jobs using atomic update/row lock (e.g. `FOR UPDATE SKIP LOCKED` where driver/transaction supports it); use a transaction-capable DB driver for this. Neon HTTP query interface may not support required interactive transaction semantics; verify driver and choose compatible transaction path, do not assume.

Serverless constraints: request/worker lifetime and scheduled trigger availability depend on actual hosting plan; verify runtime limits, scheduling frequency, and provider latency. Never fire-and-forget promises after response. Preferred design: job persisted and processed by authenticated scheduled/managed worker, each invocation bounded to a stage; persist intermediate state and lease tokens; retry safely. If current hosting cannot execute durable stages within limits, use an owner-approved managed queue/worker or separate minimal worker; explicitly document cost. Dev runner can poll jobs locally. UI polls authenticated status with backoff (e.g. 2s → 5s), stops on terminal/hidden tab. An authenticated bounded inline execution option may work for demo but must still persist job state, handle timeouts and avoid duplicate generation; do not pretend background delivery exists without a worker.

External calls outside transactions; on commit verify lease token and expected stage. Ready transition and draft insert atomic. Expired lease reclaimed up to max attempt. Cancellation cooperative before next stage; user sees cancelled, no stale result published. Prevent retry storm with backoff and global caps.

## Assessment adapter

Legacy routes keep their contracts. Extract shared generation/verification functions only after tests. For mini-games create separate `activity_sessions` with immutable item references, immediate feedback and distinct scoring. For final challenge link a new journey context to a legacy exam attempt through an adapter; snapshot challenge questions, authorization and key redaction. If existing engine cannot accept a fixed vetted question set, add minimal compatible internal factory with regression tests; do not bypass timer/score. If essay grading is currently AI, preserve independent existing practice but avoid essay in P0 classroom challenges. No unreviewed AI official grades.

## Deployment & configuration

Keep existing environment names (`DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, Google OAuth variables, `GEMINI_API_KEY_1..3`). Proposed new config: `JOB_RUNNER_SECRET` (scheduler authentication), `EDUHUB_GENERATION_ENABLED`, `EDUHUB_TEACHER_MODE_ENABLED`, per-user/global quota and model override (server-only). Define `.env.example` with placeholders only, validate at startup; no client env for secrets. Do not rotate keys to evade quotas. Separate development/staging/production database and OAuth callbacks. Preview environment must not use prod DB. Apply additive migration once via approved deployment step, not every request. Feature flags allow disabling new routes/generation while preserving classic practice. Monitor status, error codes and spend; no raw source/answers in logs.

## Performance and cost

Bound source/response lengths, use cached owner-scoped artifacts, lazy-load illustrations, paginate history/class roster, batch aggregate queries, avoid N+1. Index status/due time, memberships and context keys. Use image optimization/static SVG, no heavy 3D bundle. Record actual metrics in staging. P0 single region is fine; no guarantee of worldwide low latency. Design bilingual-ready but prioritize Indonesian.
