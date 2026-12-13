# EduHub — Phase 0 Implementation Audit

**Audit date:** 2026-12-13  
**Specs reviewed:** `README.md` (handoff), `AGENTS.md`, `docs/00_PRODUCT_CONCEPT.md` through `docs/15_DECISIONS_OPEN_QUESTIONS.md`  
**Existing codebase audited:** `D:\Projects\UjianKu` (branch `main`, commit `0f400b4` — *"Pick unseen questions per student and add bank quality controls"*)  
**Audit workspace:** `D:\Projects\eduhub` (handoff documentation only; no source code or git repository yet)  
**Secrets policy:** `.env.local` was verified to exist on disk but was never read or printed.

---

## 1. Executive Summary

The existing **UjianKu** repository (`D:\Projects\UjianKu`) is a clean, compact Next.js 16 + React 19 + Tailwind CSS 4 + Drizzle ORM + Neon PostgreSQL + NextAuth v5 + Gemini (`gemini-2.5-flash`) application. It already implements several high-value foundations directly reusable by EduHub: server-side exam grading, hidden answer keys prior to submission, atomic single-submission locking (`submitted_at`), server-authoritative exam deadlines (`expires_at`), DB-backed rate limiting (`rate_limits`), PDF/DOCX/PPTX text extraction without raw file retention (`materials`), blind AI key verification, and a reusable curriculum `question_bank` with chapter-balanced unseen question selection.

However, the audit surfaced **six critical/high blockers and architectural conflicts** that must be resolved cleanly before or during Slice 1:

1. **Workspace separation (Blocker before coding):** `D:\Projects\eduhub` currently contains only the handoff docs (`README.md`, `AGENTS.md`, `docs/00–15`) and is not a git repo, while the actual UjianKu repository lives in `D:\Projects\UjianKu` (with 13 untracked local `scripts/*` files that must be preserved).
2. **Database driver lacks interactive transactions:** `lib/db/index.ts` uses `drizzle-orm/neon-http`, which does **not** support interactive transactions or `FOR UPDATE SKIP LOCKED` row locks required for durable job claiming, atomic draft publication freezes, and concurrent activity/XP/evidence writes.
3. **Critical dependency vulnerabilities:** `npm audit` reports **25 vulnerabilities (5 critical, 12 high, 7 moderate, 1 low)**, including critical advisories in `next` (`16.0.10`), `next-auth` (`5.0.0-beta.30`), `@auth/core`, `@auth/drizzle-adapter`, and `cross-spawn`, plus high advisories in `drizzle-orm` (`0.45.1`).
4. **Assessment engine zero-essay bug & sessionStorage-only state:** `lib/exam/grading.ts` hardcodes a `70% PG / 30% Essay` weighted total even when `soalEssay.length === 0` (silently capping score at 70), `app/exam/start/page.tsx` assumes essays exist, and active exams exist only in `sessionStorage` (no `GET /api/exams/[id]` reload endpoint).
5. **DOCX/PPTX XML extraction bug & missing segmentation:** `lib/exam/material.ts:54` has a regex escape bug (`\s` inside a template string literal becomes literal `s`), silently dropping XML text runs with attributes such as `<w:t xml:space="preserve">`. Extraction also silently truncates at 40,000 characters and discards page/slide boundaries needed for `sourceRefs`.
6. **Baseline build/lint/hosting gaps:** Default `npm run build` fails on Windows Turbopack TLS fetch for Google Font `Caveat` (passes with `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`); bare `npm run lint` stalls (>100s) because `eslint.config.mjs` does not ignore local `materi/`, `downloads/`, `data/`, and `scripts/` directories; and no `vercel.json`, cron config, or worker exists to execute durable multi-stage AI jobs.

---

## 2. Files Inspected

### Documentation (`D:\Projects\eduhub`)
- `README.md`, `AGENTS.md`
- `docs/00_PRODUCT_CONCEPT.md` through `docs/15_DECISIONS_OPEN_QUESTIONS.md` (all 16 files, read in numerical order)

### Existing Codebase (`D:\Projects\UjianKu`)
- **Config & root:** `package.json`, `package-lock.json` (version verification), `README.md`, `.env.example`, `.gitignore`, `next.config.ts`, `drizzle.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `proxy.ts`, `public/manifest.json`
- **Database & migrations:** `lib/db/index.ts`, `lib/db/schema.ts`, `lib/db/migrations/0000_clever_tempest.sql` through `0005_question_bank_quality.sql`, `lib/db/migrations/meta/_journal.json`
- **Core libraries:** `lib/auth.ts`, `lib/gemini.ts`, `lib/rate-limit.ts`, `lib/prompts.ts`, `lib/constants.ts`, `lib/metadata.ts`, `lib/utils.ts`
- **Exam engine:** `lib/exam/ai-json.ts`, `lib/exam/bank.ts`, `lib/exam/generate.ts`, `lib/exam/grading.ts`, `lib/exam/kurikulum.ts`, `lib/exam/material.ts`, `lib/exam/review.ts`, `lib/exam/select.ts`, `lib/exam/stats.ts`, `lib/exam/store.ts`
- **API routes (all 8):** `app/api/auth/[...nextauth]/route.ts`, `app/api/auth/register/route.ts`, `app/api/generate-questions/route.ts`, `app/api/exams/[id]/submit/route.ts`, `app/api/exams/[id]/retake/route.ts`, `app/api/results/[id]/route.ts`, `app/api/upload/route.ts`, `app/api/user/stats/route.ts`
- **Pages & layouts:** `app/layout.tsx`, `app/globals.css`, `app/page.tsx`, `app/dashboard/page.tsx`, `app/login/page.tsx`, `app/register/page.tsx`, `app/error.tsx`, `app/not-found.tsx`, `app/sitemap.ts`, `app/exam/setup/page.tsx`, `app/exam/setup/layout.tsx`, `app/exam/start/page.tsx`, `app/exam/start/layout.tsx`, `app/exam/result/page.tsx`, `app/exam/result/layout.tsx`
- **Hooks, types & components:** `hooks/useExamStore.ts`, `hooks/useGenerateExam.ts`, `hooks/useTimer.ts`, `types/index.ts`, `types/next-auth.d.ts`, `types/result.ts`, `components/home/LandingPage.tsx`, `components/auth/*`, `components/exam/*`, `components/result/*`, `components/ui/*`, `components/ErrorBoundary.tsx`, `components/providers/SessionProvider.tsx`
- **Tests & scripts:** `tests/select.test.ts`, `scripts/verify-bank.mjs`
- **Git status:** Verified branch `main` at `0f400b4` with 13 untracked local files/dirs under `scripts/` (`batch-generate-all.ts`, `batch_generator.py`, `curriculum_topics.py`, `generate_bank_*.py`, `generators/`, `import-bank.*`, `test-models.ts`, `test_pipeline.py`, `validate-bank.py`). None were modified.

---

## 3. Baseline Verification Results (`D:\Projects\UjianKu`)

Local toolchain: Node `v24.11.1`, npm `11.6.2` (lockfile uses `package-lock.json` -> `npm` is the project package manager).

| Check | Exact Command | Result | Details |
|---|---|---|---|
| Unit tests | `npm test` (`node --test tests/*.test.ts`) | **PASS** (exit 0) | 12/12 passed in 173.6ms (`tests/select.test.ts` only). Emits `MODULE_TYPELESS_PACKAGE_JSON` warning. Zero DB, API, auth, grading, material, or UI tests exist. |
| Typecheck | `npx tsc --noEmit` | **PASS** (exit 0) | Zero TypeScript errors (`strict: true`). |
| Lint (default) | `npm run lint` (`eslint`) | **STALLED / CANCELED** | Ran >100s with no output because `eslint.config.mjs` does not ignore local `materi/`, `downloads/`, `data/`, or `scripts/`. |
| Lint (app sources) | `npx eslint app components hooks lib types tests proxy.ts` | **PASS** (exit 0) | 0 errors, 0 warnings in 35s. |
| Production build (default) | `npm run build` (`next build`) | **FAIL** (exit 1) | Turbopack TLS error fetching `Caveat` from Google Fonts in `components/home/LandingPage.tsx`. |
| Production build (system TLS) | `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1 npm run build` | **PASS** (exit 0) | Compiled in 19.3s, 13/13 static pages built in 2.6s. Emits outdated `baseline-browser-mapping` warning. |
| Dependency audit | `npm audit --json` | **FAIL (25 CVEs)** | **5 critical**, **12 high**, **7 moderate**, **1 low** (`fixAvailable` on all). |
| Integration / E2E / Staging | N/A | **NOT RUN** | No integration/E2E suite or staging DB configured yet. |

### Verified Installed Versions (from `package-lock.json`)
- `next`: `16.0.10` | `react` / `react-dom`: `19.2.3` | `typescript`: `5.9.3` | `tailwindcss`: `4.1.17`
- `drizzle-orm`: `0.45.1` | `drizzle-kit`: `0.31.8` | `@neondatabase/serverless`: `1.0.2`
- `next-auth`: `5.0.0-beta.30` | `@auth/drizzle-adapter`: `1.11.1` | `bcryptjs`: `3.0.3`
- `@google/generative-ai`: `0.24.1` | `unpdf`: `2.2.1` | `jszip`: `3.10.2`
- `framer-motion`: `12.23.26` | `lucide-react`: `0.559.0` | `eslint`: `9.39.1`
- **Not installed:** `zod` (only transitive), `vitest`, `@playwright/test`, `ws`.

---

## 4. AS-IS Architecture & Schema Map

### 4.1 Database Tables (`lib/db/schema.ts`, migrations `0000`–`0005`)

All IDs are `uuid` (`defaultRandom()`), timestamps are `timestamp` without time zone, and structured columns use `json` (not `jsonb`).

| Table | PK & Important Columns | Ownership / Constraints | Notes |
|---|---|---|---|
| `users` | `id (uuid)`, `name`, `email (unique)`, `email_verified`, `image`, `password`, `role (default 'user')`, `created_at`, `updated_at` | NextAuth DrizzleAdapter compatible | `role` is unused in app code; password hashed with bcrypt cost 12. |
| `accounts`, `sessions`, `verification_tokens` | Standard Auth.js adapter tables (`user_id` FK cascade) | `session.strategy = "jwt"` | `sessions` and `verification_tokens` are unused at runtime due to JWT strategy. |
| `exams` | `id (uuid)`, `user_id (nullable, set null)`, `jenjang`, `kelas`, `semester`, `mata_pelajaran`, `soal_pg (json)`, `soal_essay (json)`, `uploaded_file_url`, `durasi_menit`, `expires_at`, `submitted_at`, `retake_of_exam_id`, `created_at` | Owner if `user_id` non-null; guest bearer-UUID if `user_id` null | Stores full snapshot (including answer keys). `submitted_at` acts as atomic single-submit lock (`WHERE submitted_at IS NULL`). |
| `exam_results` | `id (uuid)`, `exam_id (cascade)`, `user_id (nullable, set null)`, `jawaban_pg`, `jawaban_essay`, `nilai_pg`, `nilai_essay`, `nilai_total`, `benar_pg`, `salah_pg`, `status`, `penilaian_detail`, `pembahasan`, `waktu_mulai`, `waktu_selesai`, `durasi_menit`, `created_at` | Owner read via `GET /api/results/[id]` | **No `UNIQUE(exam_id)` constraint.** Guests cannot reload past results after leaving `sessionStorage`. |
| `rate_limits` | `PK(key, window_start)`, `count` | DB fixed-window upsert | Used for generate/submit/retake/upload/register/loginPerEmail + global generate cap. |
| `materials` | `id (uuid)`, `user_id (cascade)`, `file_name`, `text_content`, `char_count`, `created_at` | Strictly owner-scoped | Raw file is **not** stored. No `GET` list or `DELETE` endpoint yet. |
| `question_bank` | `id (uuid)`, `jenjang`, `kelas`, `semester`, `mapel_id`, `tipe`, `fingerprint`, `soal (json)`, `use_count`, `aktif`, `bab`, `catatan`, `verified_at`, `created_at` | Unique `(jenjang, kelas, semester, mapel_id, tipe, fingerprint)` | **Reusable bank exists** (backed by 228 local JSONL files + `data/kurikulum.json`), scoped to Kemendikdasmen curriculum subjects, not uploaded materials. |

### 4.2 API Endpoints & Current Contracts

All legacy endpoints return `{ success: true, data }` on success and `{ error: string }` on error.

| Route | Auth & Rate Limit | Actual Behavior & Constraints |
|---|---|---|
| `GET/POST /api/auth/[...nextauth]` | Public; `loginPerEmail` (10 / 15m) in `Credentials.authorize` | Google OAuth + Credentials JWT. `session.user.id` populated via JWT callback. No IP rate limit on credentials login. |
| `POST /api/auth/register` | Guest IP (5 / hr) | Validates email regex + password 6–72 chars. Returns 400 `"Email sudah terdaftar"` if duplicate (enumeration signal). |
| `POST /api/upload` | Auth required; user (10 / hr) | Multipart `file` <= 10MB, PDF/DOCX/PPTX, extracts text into `materials`. Returns `{ materialId, fileName, charCount }`. |
| `POST /api/generate-questions` | Guest IP (3/hr) or User (10/hr) + Global (150/hr on AI call); `maxDuration = 120` | If no `materialId` and `question_bank` has >= `2x` requested counts, serves from bank via `selectQuestions` (avoids last 30 exams seen per user). Otherwise calls Gemini parallel batches + Jaccard dedup + blind key verify + key balancing, then saves curriculum questions to bank. Always requires `MIN_SOAL_PG=10`, `MIN_SOAL_ESSAY=2`. Returns `PublicExam` (keys stripped). |
| `POST /api/exams/[id]/submit` | Guest (10/hr) or User (20/hr); `maxDuration = 120` | Checks `findAccessibleExam` and `expiresAt + 2 min grace` (410 if expired). Atomically claims `submitted_at` (409 if already claimed). Grades PG deterministically and essays via Gemini (throws on failure and releases `submitted_at`). Generates AI review (`generateReview`), inserts `exam_results`, returns full result + keys. |
| `POST /api/exams/[id]/retake` | Guest (10/hr) or User (20/hr) | Requires `source.submittedAt != null` (409 otherwise). Copies exact `soalPG`/`soalEssay` into a new `exams` row with fresh `expiresAt`. |
| `GET /api/results/[id]` | Auth required; owner-scoped | Validates UUID, returns stored result/review/full exam for `exam_results.user_id = session.user.id`. |
| `GET /api/user/stats` | Auth required | Returns `getUserStats(userId, 5)` (totals, pass rate, subject averages, recent 5). |

### 4.3 Auth, Proxy, Timer & Question History Behavior
- **Proxy (`proxy.ts`):** Next.js 16 proxy wraps `auth()`, redirects logged-in users away from `/login` and `/register` to `/dashboard`, and redirects unauthenticated users away from `/dashboard/:path*` to `/login`.
- **Timer (`hooks/useTimer.ts` & `lib/exam/store.ts`):** Server computes `expiresAt = now + calculateDuration(pg, essay)` (min 30m, max 180m). Client counts down from server `expiresAt` each tick (refresh does not add time) and auto-submits on timeout. Server rejects submissions after `expiresAt + 2 min` with `410` without auto-finalizing the exam.
- **Question history:** `lib/exam/bank.ts:seenBy()` scans the user's last 30 exams in the exact `(jenjang, kelas, semester, mataPelajaran)` scope and hashes `pertanyaan` with SHA-1 (`fingerprint`) so `selectQuestions` prioritizes unseen questions first, then oldest-seen, balanced proportionally across chapters (`bab`).

---

## 5. Reuse Map

| Component / Capability | AS-IS Location | Strategy | Required Adaptation |
|---|---|---|---|
| Auth & session | `lib/auth.ts`, `app/api/auth/*`, `components/auth/*` | **Reuse + harden** | Add DB-backed capability queries (`user_capabilities`), IP login rate limit, fix register duplicate handling, support post-login redirect to `/learn` (while keeping `/dashboard` working). |
| Postgres + Drizzle ORM | `lib/db/index.ts`, `lib/db/schema.ts`, `drizzle.config.ts` | **Reuse + extend** | Keep existing tables unchanged; add transactional Neon WebSocket `Pool` client (`drizzle-orm/neon-serverless`) for atomic EduHub workflows alongside additive migrations (`0006+`). |
| Rate limiting | `lib/rate-limit.ts`, `rate_limits` table | **Reuse + extend** | Add EduHub action limits (`adventureGenerate`, `classJoin`, `activitySubmit`, `issueReport`, `loginPerIp`); replace fire-and-forget cleanup with bounded explicit or safe awaited cleanup. |
| Material extraction | `lib/exam/material.ts`, `app/api/upload/route.ts`, `materials` table | **Reuse after bugfix** | Fix XML `\s` regex bug (`\\s`), add true decompressed byte cap, strip control chars, preserve page/slide segments (`extractMaterialSegments`), surface truncation transparently (no silent cut), add `GET`/`DELETE` material endpoints. |
| Gemini client & JSON parsing | `lib/gemini.ts`, `lib/exam/ai-json.ts`, `lib/exam/generate.ts` | **Reuse via adapter** | Wrap in `lib/ai/` with prompt/schema versioning, Zod strict validation, bounded backoff retry, token/latency logging (no raw source logged), and explicit `verification_status` (never silently keep unverified items as verified). Review multi-key rotation policy with owner. |
| Assessment engine | `lib/exam/store.ts`, `lib/exam/grading.ts`, `lib/exam/review.ts`, `/api/exams/*` | **Preserve legacy + add adapter** | Keep classic UjianKu routes untouched. Add `lib/assessment/` adapter for: (a) deterministic mini-game scoring (MCQ, T/F, Matching) with immediate feedback; (b) fixed-item Final Challenge linked to `exams` via `createFixedChallengeExam()` with 0-essay 100%-PG scoring fix, configurable challenge duration (5–20m), server-side `GET` hydration, and idempotent progress reconciliation. |
| Question bank & curriculum | `question_bank`, `lib/exam/bank.ts`, `lib/exam/select.ts`, `data/kurikulum.json` | **Preserve for classic + optional topic helper** | Keep untouched for classic UjianKu. EduHub adventures store their own version-scoped `items` (to support arbitrary uploads/topics and teacher edits/immutability). `data/kurikulum.json` can optionally power quick topic presets. |
| UI & styling primitives | Tailwind 4 (`app/globals.css`), `lucide-react`, `framer-motion`, `lib/utils.ts` | **Extend with EduHub design system** | Keep legacy utility classes so `/exam/*` and `/dashboard` never break. Add EduHub semantic tokens (`--eduhub-*`), `prefers-reduced-motion` support, fix viewport zoom lock in `app/layout.tsx`, build `components/eduhub/*` primitives and original SVG assets (`public/eduhub/`). |

---

## 6. Conflicts with Specifications (`docs/00`–`15`)

| ID | Spec Reference | Spec Expectation | Actual UjianKu Finding | Resolution Plan |
|---|---|---|---|---|
| C01 | `README.md`, `AGENTS.md` | EduHub docs live inside the UjianKu repository | `D:\Projects\eduhub` has only docs (no git/code); UjianKu repo is at `D:\Projects\UjianKu` | Confirm merge/copy strategy with owner before Slice 1 (see Section 10). |
| C02 | `08_ARCHITECTURE.md`, `09_DATABASE.md`, `10_API_CONTRACTS.md` | Interactive DB transactions with row locks (`FOR UPDATE SKIP LOCKED`) | `lib/db/index.ts` uses `drizzle-orm/neon-http` (stateless HTTP; no interactive tx or row locks) | Introduce `drizzle-orm/neon-serverless` `Pool` client for transactional operations; verify against Neon/Postgres in Slice 1. |
| C03 | `08_ARCHITECTURE.md`, `03_PRD.md` (FR-08) | Final Challenge reuses UjianKu engine with 6–10 vetted fixed items and no AI essay grading in classroom P0 | `gradeExam` hardcodes `70% PG + 30% Essay` (caps 0-essay score at 70); `createExam` clamps min duration to 30m; `generate-questions` requires >=10 PG and >=2 Essay; `/exam/start` depends on `sessionStorage` and assumes essays exist | Add internal `lib/assessment/challenge-adapter.ts` + dedicated Challenge player/shell (or conditional zero-essay support) with dynamic weight when `soalEssay.length === 0`, server hydration, and idempotent reconciliation into `learning_contexts`. Leave legacy exam flow unchanged. |
| C04 | `07_AI_ADAPTIVE_ENGINE.md` | No silent truncation of >40k char sources; preserve page/slide segments for `sourceRefs`; never pass unverified items silently | `material.ts` silently slices at 40k chars, merges PDF pages into one string, and has a regex bug dropping `<w:t xml:space="preserve">`; `generate.ts` silently keeps unverified chunks when verification call errors | Fix `material.ts` XML regex and add segmented extraction (`source_snapshots.segments`) + explicit truncation metadata/warning. In EduHub pipeline, mark items `verified`/`flagged`/`unverified` explicitly and block publish/activation on invalid items. |
| C05 | `07_AI_ADAPTIVE_ENGINE.md`, `08_ARCHITECTURE.md` | No uncontrolled API-key rotation to bypass provider quotas | `lib/gemini.ts` rotates `GEMINI_API_KEY_1..3` round-robin in memory | Confirm key policy with owner (Q11); default to primary key or approved configuration with strict DB-enforced per-user and global quotas. |
| C06 | `08_ARCHITECTURE.md`, `15_DECISIONS` (Q04) | Durable DB generation jobs executed by authenticated worker/scheduler; no fire-and-forget | No worker, cron, or `vercel.json` exists; legacy generation runs inline (`maxDuration = 120`) | Implement durable `generation_jobs` table + lease tokens + `POST /api/internal/jobs/run` (secret-authenticated) + bounded stage-stepping runner so local dev and serverless hosting work without fake background promises. Verify target hosting plan with owner. |
| C07 | `09_DATABASE.md` | `timestamptz`, `jsonb`, `user_capabilities`, unique constraints | Existing tables use `uuid`, `timestamp` (no TZ), `json`, `users.role`, and `exam_results` has no `UNIQUE(exam_id)` | Keep existing tables untouched for backward compatibility; all new EduHub tables use `uuid` FKs matching `users.id`/`materials.id`/`exams.id`, `timestamptz`, `jsonb`, and strict unique/check constraints. |
| C08 | `10_API_CONTRACTS.md` | Response envelope `{ data }` and structured `{ error: { code, message, requestId, fieldErrors } }` | Legacy routes return `{ success: true, data }` and `{ error: string }` | Keep legacy routes unchanged; adopt `10_API_CONTRACTS.md` envelope consistently for all new EduHub API routes. |
| C09 | `04_UX_FLOWS.md`, `05_DESIGN_SYSTEM.md`, `03_PRD.md` (FR-01) | Authentic claims, no broken controls, pinch-zoom enabled, reduced motion respected, `next/font` | `LandingPage.tsx` claims `"< 5s Generate AI"` & has truncated `"..."` copy; `/exam/result` has dead filter & expand-all buttons; `app/layout.tsx` disables pinch zoom; `globals.css` blocks on 5 Google Fonts via CSS `@import` and lacks reduced-motion support; `public/manifest.json` has invalid JSON comment | Replace landing page with authentic EduHub experience (linking clearly to classic UjianKu), fix `app/layout.tsx` viewport & `manifest.json`, move fonts to `next/font` / local-safe setup, respect `prefers-reduced-motion`, and fix dead buttons on `/exam/result` if touching legacy views (or document as legacy debt). |
| C10 | `04_UX_FLOWS.md` | Authenticated learner default home is `/learn`; teacher can switch to `/teacher`; classic `/dashboard` remains reachable | `proxy.ts`, `LoginForm.tsx`, and `RegisterForm.tsx` hardcode redirect to `/dashboard` | Update post-login default redirect to `/learn` (with `?next=` safe internal path validation), protect `/learn/:path*`, `/teacher/:path*`, `/settings`, and `/dashboard/:path*` in `proxy.ts`, and keep `/dashboard` fully functional and linked. |

---

## 7. Security, Privacy & Technical Debt Gaps

### Critical / High
1. **25 npm vulnerabilities (5 critical, 12 high):** `next` (`16.0.10`), `next-auth` (`5.0.0-beta.30`), `@auth/core`, `@auth/drizzle-adapter`, `cross-spawn`, `drizzle-orm` (`0.45.1`), etc. Must be patched before staging/demo deployment.
2. **Missing security headers / CSP:** `next.config.ts` sets no `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, or `frame-ancestors` header.
3. **Missing `Cache-Control: private, no-store` on sensitive endpoints:** Privileged reads (`/api/results/[id]`, `/api/user/stats`, and all upcoming EduHub private/draft/progress endpoints) need explicit `no-store`.
4. **Zip decompression trust in `lib/exam/material.ts:65`:** Checking `_data.uncompressedSize` trusts ZIP central-directory headers (forgable in zip bombs) and lacks actual extracted byte counting/timeout.
5. **No IP rate limit on credentials login (`lib/auth.ts`):** Only `login:${email}` is limited, allowing password spraying across accounts from a single IP.
6. **No schema validation library (`zod`) installed:** Current API handlers rely on ad-hoc `typeof` checks and do not reject unknown fields or deeply validate AI JSON outputs.

### Medium / Low
7. **UUID cast 500 error:** `POST /api/generate-questions` passes unvalidated `materialId` directly into a Postgres `uuid` query.
8. **Register email enumeration & race:** `POST /api/auth/register` discloses existing emails (`"Email sudah terdaftar"`) and lacks unique-violation (`23505`) error handling.
9. **Missing `UNIQUE(exam_id)` on `exam_results` & non-idempotent submit retry:** Network drops after DB insert return `409` instead of the stored result.
10. **Accessibility & hygiene bugs:** `userScalable: false` / `maximumScale: 1` in `app/layout.tsx`; invalid comment in `public/manifest.json`; dead filter & expand-all buttons in `app/exam/result/page.tsx`; `eslint.config.mjs` missing ignores for `materi/`, `downloads/`, `data/`, `scripts/`; unawaited fire-and-forget cleanup in `lib/rate-limit.ts:54-58`.
11. **No privacy/deletion controls (`FR-18`):** No UI or API to view/delete uploaded materials, delete personal adventures, manage motion/sound preferences, or display AI/data-sharing notices.
12. **Zero XSS sinks found:** Static grep across `app/`, `components/`, `lib/` confirmed zero occurrences of `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, or `new Function`. Maintain this invariant strictly for all AI-generated content.

---

## 8. Data Migration Plan (Additive, Zero-Destructive)

All migrations will be **strictly additive** (starting at `0006_eduhub_*.sql` in `lib/db/migrations/`), preserving every existing row in `users`, `accounts`, `sessions`, `exams`, `exam_results`, `rate_limits`, `materials`, and `question_bank`.

### Migration Strategy
1. **Pre-migration safety:** Snapshot/branch Neon DB (or local test Postgres) before applying any migration. Never test migrations directly on production data.
2. **Type compatibility:**
   - Foreign keys to `users.id`, `materials.id`, `exams.id` use `uuid`.
   - New EduHub primary keys use `uuid default gen_random_uuid()`.
   - Timestamps use `timestamp with time zone` (`timestamptz`); streak calendar dates use `date`.
   - Structured payloads (`segments`, `lesson_blocks`, `public_payload`, `answer_payload`, `source_refs`, `intermediate`, `metadata_safe`) use `jsonb`.
3. **Planned additive tables (matching `09_DATABASE.md`, grouped by slice):**
   - **Migration `0006` (Foundation & Authz):** `user_capabilities` (`PK(user_id, capability)`), `user_preferences` (`PK(user_id)`, timezone default `'Asia/Jakarta'`, `reduced_motion`, `sound_enabled`), `source_snapshots`, `generation_jobs` (with `UNIQUE(actor_id, request_key)` and `INDEX(state, next_run_at)`), `audit_events`.
   - **Migration `0007` (Adventures & Content):** `adventures`, `adventure_versions` (`UNIQUE(adventure_id, version_no)`), `topics` (`UNIQUE(version_id, key)`), `topic_edges` (unique pair), `nodes` (`UNIQUE(version_id, sort_order)`), `items` (`UNIQUE(version_id, canonical_hash)`), `node_items` (`PK(node_id, item_id)`), `issue_reports`.
   - **Migration `0008` (Contexts, Sessions, Evidence & Rewards):** `classrooms`, `class_invites` (`UNIQUE(code_digest)`), `class_memberships` (`PK(classroom_id, user_id)`), `class_publications`, `learning_contexts` (partial unique `(learner_id, version_id) WHERE publication_id IS NULL` + unique `(learner_id, publication_id) WHERE publication_id IS NOT NULL` + `CHECK` on `mode`), `activity_sessions` (unique `(context_id, request_key)` and nullable `legacy_exam_id` FK to `exams.id`), `activity_item_results` (`PK(session_id, item_id)`), `node_progress` (`PK(context_id, node_id)`), `topic_evidence` (`PK(context_id, topic_id)`), `recovery_missions`, `xp_ledger` (`UNIQUE(user_id, event_key)`), `learning_days` (`PK(user_id, local_date)`).
4. **Cross-version integrity:** Enforce same-version invariants via composite foreign keys where practical (e.g., `(version_id, id)` unique targets on `topics`, `nodes`, `items` referenced by `topic_edges`, `node_items`, `nodes`) plus transactional checks and integration tests.
5. **Rollback posture:** Roll back via feature flags (`EDUHUB_GENERATION_ENABLED=false`, `EDUHUB_TEACHER_MODE_ENABLED=false`) and application code revert; keep additive tables intact so no user data is deleted.

---

## 9. Prioritized P0 Implementation Plan (Vertical Slices)

Following `AGENTS.md`, `02_SCOPE.md`, `03_PRD.md`, and `13_ROADMAP_COMPETITION.md`, development proceeds in six verifiable vertical slices. Every slice must pass typecheck, targeted lint, tests, and production build before moving on.

| Slice | Gate | Requirements (`03_PRD`) | Scope & Deliverables | Key Verification (`12_TESTING_RELEASE`) |
|---|---|---|---|---|
| **Slice 0: Repo Prep & Security Baseline** | G0 | Setup / hygiene | Merge docs into active repo (per owner choice), patch critical/high CVEs (if approved), fix `eslint.config.mjs` ignores, `public/manifest.json`, `app/layout.tsx` zoom lock, font TLS/loading setup, add `zod`, configure security headers in `next.config.ts`, add Neon transactional `Pool` client (`dbTx`), fix `material.ts` XML regex + segmented extraction + truncation disclosure, add feature flags & `.env.example` updates. | Baseline `npm test`, `npm run lint`, `npm run build`, legacy `/exam/*` smoke (`T01`, `T02`, `T04`). |
| **Slice 1: Foundation, Design Tokens & Seeded World** | G0→G1 | FR-01, FR-02, FR-16, FR-18 (partial) | EduHub design tokens (`05_DESIGN_SYSTEM.md`), reduced-motion CSS/preferences, original SVG explorer mascot (**Pip** provisional) & Cyber City map art, Landing page (`/`) with honest copy + classic UjianKu entry, Auth/proxy route protection + `user_capabilities` DB checks, `migrations 0006–0008`, `GET`/`DELETE` materials, `/settings` preferences, seeded demo fixtures (`14_CONTENT_DEMO.md`: Teacher Rina, Learner Nara, Learner Bima, Outsider, Cyber City world). | `T23`, `T24`, `T26`, capability & IDOR unit tests, migration test on clean DB. |
| **Slice 2: Dynamic Adventure Generation & Personal Map** | G1 | FR-03, FR-04, FR-05, FR-06, FR-17 | Durable `generation_jobs` state machine + lease/retry/cancel + `POST /api/internal/jobs/run` + bounded stage runner, Gemini structured adventure pipeline (`lib/ai/`: outline DAG → lessons → MCQ/T-F/Matching practice + challenge + recovery reserves → Zod validation + blind verification + sourceRefs check), `/learn`, `/learn/new`, `/learn/generations/[id]`, draft preview/edit/report & immutable activation (`/learn/adventures/[id]` interactive SVG+HTML map + list alternative). | `T04`–`T08`, `T22`, `T27` with deterministic fake Gemini adapter + 1 budgeted live smoke test. |
| **Slice 3: Interactive Player, Assessment & Adaptive Recovery** | G2 | FR-07, FR-08, FR-09, FR-10 | Focused player (`/learn/adventures/[id]/play/[nodeId]`) for Lesson, MCQ, True/False, and accessible tap/keyboard Matching; strict allowlisted public DTOs (zero key leakage before submit); atomic transactional `POST /api/activities/:id/submit` (idempotent, score, feedback, `node_progress`, `topic_evidence`, `xp_ledger`, `learning_days` local timezone streak); deterministic recovery engine (`>=3 items & <60%` review recommended, optional review after wrong answer, unseen reserve selection, lesson fallback); UjianKu Final Challenge adapter (fixed vetted items, 0-essay 100%-PG scoring fix, server deadline & single finalization, idempotent reconciliation); `/learn/adventures/[id]/results`. | `T01`–`T03`, `T09`–`T14`, concurrent submit & key-leakage inspection tests. |
| **Slice 4: Lightweight Teacher Studio & Classroom Loop** | G3 | FR-11, FR-12, FR-13, FR-14, FR-15, FR-18 | Teacher workspace (`/teacher`) gated by DB `teacher` capability; create classroom + atomic owner membership; hashed random 8+ char invite codes with rotate/revoke + rate-limited `/learn/classes` join; split-view draft reviewer & editor (`/teacher/adventures/[id]/review`) with `expectedRevision` optimistic concurrency + explicit review confirmation + immutable publication freeze; student classroom contexts isolated from private practice; teacher class dashboard (`/teacher/classes/[id]`) with real enrolled/started/completed/topic denominators (never treating unattempted as zero); member revocation, publication archive, issue reporting (`POST /api/issues`), personal adventure/material deletion (`DELETE /api/adventures/:id`). | `T15`–`T21`, `T25`, `T28`, full cross-tenant IDOR & revoked-member security matrix. |
| **Slice 5: Polish, Accessibility, QA & Demo Evidence** | G4 | All P0 | Visual polish across 360/390/768/1024/1440px, keyboard-only & screen-reader verification (live regions, focus management, Matching without drag), WCAG AA contrast check on all tokens, loading/error/offline/empty states audit, full regression suite (classic UjianKu + EduHub), live Gemini smoke measurements (latency & token usage), synthetic demo runbook (`13_ROADMAP_COMPETITION.md`), update `docs/IMPLEMENTATION_PROGRESS.md` and `docs/15_DECISIONS_OPEN_QUESTIONS.md`. | Full `T01`–`T28` checklist, screenshot review, secret/key leak audit. |

### Dependency Additions Needed (Minimal & Justified)
- **`zod` (production dependency):** Required for strict schema validation of AI JSON outputs and API payloads with unknown-field rejection (`07_AI_ADAPTIVE_ENGINE.md`, `10_API_CONTRACTS.md`).
- **Optional `tsx` or `vitest` / `@playwright/test` (devDependencies):** Node 24's built-in `node --test` already runs `.ts` unit tests natively (`tests/select.test.ts`), so unit and DB integration tests do not strictly require adding Vitest unless path-alias resolution (`@/*`) proves cumbersome. Playwright is recommended in Slice 5 for automated viewport/keyboard/E2E verification if owner approves.
- **No Redis, no separate backend service, no game engine, no vector DB.**

### Relative Effort Estimates
Consistent with `13_ROADMAP_COMPETITION.md`:
- Slice 0 + Slice 1 (Prep, security baseline, schema, tokens, seeded world): ~15%
- Slice 2 (Durable jobs, AI adventure pipeline, draft preview/activate, map): ~25%
- Slice 3 (Mini-game player, evidence, recovery, XP/streak, Challenge adapter): ~25%
- Slice 4 (Teacher Studio, classes, invite codes, review/publish, scoped progress): ~15%
- Slice 5 (Polish, accessibility, security matrix, regression QA, demo): ~20%

---

## 10. Decisions & Blockers Needing Owner Approval

Per `AGENTS.md` and `docs/15_DECISIONS_OPEN_QUESTIONS.md`, please confirm the following before we modify code or deploy:

| Priority | Item / Ref | Issue | Options / Recommendation |
|---|---|---|---|
| **BLOCKER 1** | Workspace & Repo Layout | `D:\Projects\eduhub` has only docs (no git/code); actual UjianKu repo is in `D:\Projects\UjianKu` (with 13 untracked `scripts/*`). | **(Recommended A)** Copy `AGENTS.md`, `README.md` (as `EDUHUB-HANDOFF.md`), and `docs/` into a new feature branch (e.g., `feat/eduhub-mvp`) in `D:\Projects\UjianKu` (preserving all untracked scripts), OR **(B)** Clone `D:\Projects\UjianKu` into `D:\Projects\eduhub` so `D:\Projects\UjianKu` stays completely untouched as backup. |
| **DECISION 2** | Critical Dependency CVEs | `npm audit` found 5 critical (`next`, `next-auth`, `@auth/core`, `@auth/drizzle-adapter`, `cross-spawn`) and 12 high (`drizzle-orm`, etc.) CVEs. | **(Recommended)** Apply targeted security patch upgrades (`next`, `next-auth`, `@auth/drizzle-adapter`, `drizzle-orm`) in Slice 0 and re-verify tests + build before building new features. |
| **DECISION 3** | Competition Eligibility (`Q01`) | IDN Fest prior-work reuse, AI disclosure, category, theme, and dates are unconfirmed. | Owner to confirm with IDN Fest organizers. Local development can proceed privately (Gate G0), but do not submit until confirmed. |
| **DECISION 4** | Hosting & Job Execution (`Q04`) | Target hosting plan (Vercel Hobby vs Pro vs self-hosted) determines `maxDuration` and cron/worker support for durable generation jobs. | **(Recommended for P0)** Implement durable Postgres `generation_jobs` + secret-protected `POST /api/internal/jobs/run` + authenticated bounded stage-stepping runner (zero paid queue infra required); confirm actual hosting plan before staging deploy. |
| **DECISION 5** | Gemini Key Policy & Quota (`Q11`) | `lib/gemini.ts` currently rotates `GEMINI_API_KEY_1..3`; specs forbid uncontrolled rotation to evade provider quotas. | **(Recommended)** Use single primary key (`GEMINI_API_KEY_1`, falling back only if explicitly configured within provider ToS) + strict per-user/global DB quotas (`EDUHUB_GEN_MAX_PER_USER_DAY`, `EDUHUB_GEN_MAX_GLOBAL_DAY`). |
| **DECISION 6** | Teacher Capability Grant (`Q05`) | How users become teachers in P0. | **(Recommended)** Seeded demo teacher + explicit server/CLI grant (`user_capabilities` row), plus optional invite/toggle only if owner explicitly approves self-service teacher mode for competition judges to test. |
| **DECISION 7** | Brand Assets, Archive & Retention (`Q06`, `Q09`, `Q10`, `Q13`) | Provisional mascot (**Pip**), indigo palette, Cyber City theme, retention windows (30d failed jobs, 30–90d logs), archive-during-attempt policy, and no raw file retention. | **(Recommended)** Keep spec defaults for P0 synthetic demo: original SVG **Pip** + Cyber City world, no raw file storage, archive denies new starts while letting authorized in-progress members finish, revoked members denied immediately. |

---

## 11. Next Authorized Step

Once the owner confirms **Blocker 1 (workspace layout)** and **Decisions 2–7** (or approves defaults), we will begin **Slice 0 (Repo Prep & Security Baseline)** and create `docs/IMPLEMENTATION_PROGRESS.md` to track every requirement ID, changed file, migration, and verified test result.
