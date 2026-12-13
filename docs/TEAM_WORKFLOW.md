# EduHub — Team Division, Ownership & Anti-Slop Workflow

This document is the single source of truth for how the 3-person EduHub team collaborates in parallel without merge conflicts, boundary violations, or AI slop.

---

## 1. Team Roster & Roles

| Member | Role | Core Responsibility |
|---|---|---|
| **Hammad** | **Team Leader & Software Architect** | System architecture, shared TypeScript contracts, Drizzle schema & additive migrations, NextAuth + DB-backed authorization (`user_capabilities`), security headers/CVE patching, legacy UjianKu compatibility, PR review & `main` branch integration, deployment & IDN Fest demo strategy. |
| **Ziyad** | **Feature, Backend, AI & Assessment Engineer** | Dynamic AI Adventure generation pipeline, durable Postgres job runner, Zod schema & blind verification, adaptive topic evidence & comeback mission engine, mini-game scoring & XP/streak ledger, UjianKu Final Challenge adapter, Classroom & Teacher APIs, automated unit/integration tests, demo seed scripts. |
| **Dzaki** | **Frontend, UI/UX, Design System & Motion Engineer** | EduHub design tokens & typography, original explorer mascot (**Pip**) & **Cyber City** SVG illustrations, Landing page, Student Home, Interactive Journey Map UI, Game-like Activity Player UI (Lesson, MCQ, T/F, Accessible Matching), Results & Comeback Mission UI, calm Teacher Studio & Class Dashboard UI, mobile responsiveness, keyboard/a11y & reduced motion. |

---

## 2. Parallel Collaboration Flow

```mermaid
flowchart LR
  H["Hammad (Leader / Architect)"] --> C["Shared Contracts, DB Schema, Authz"]
  C --> Z["Ziyad (Features / Backend / AI)"]
  C --> D["Dzaki (UI/UX / Frontend / Motion)"]

  Z --> ZOut["API Routes, AI Pipeline, Scoring, Adaptation, Hooks, Tests"]
  D --> DOut["Design Tokens, Original SVGs, Map & Player UI, Teacher Studio UI"]

  ZOut --> PRZ["PR feat/ziyad-*"]
  DOut --> PRD["PR feat/dzaki-*"]

  PRZ --> Gate["Hammad Review + Anti-Slop + CI Gate"]
  PRD --> Gate
  Gate --> Main["main branch"]
```

---

## 3. Strict File & Directory Ownership Matrix

Every teammate (and every AI coding agent acting on their behalf) MUST respect these write boundaries.

| Area / Path | Owner (Write) | Other Members | Cross-Boundary Rule |
|---|---|---|---|
| `lib/db/**`, `drizzle.config.ts` | **Hammad** | Read-only | Ziyad/Dzaki propose schema needs via PR note or `docs/15_DECISIONS_OPEN_QUESTIONS.md`; Hammad writes/approves additive migration. |
| `lib/auth.ts`, `lib/authz/**`, `proxy.ts`, `lib/rate-limit.ts` | **Hammad** | Read-only | Security & tenant isolation stay centralized under Leader review. |
| `next.config.ts`, `package.json`, `package-lock.json`, `eslint.config.mjs`, `.env.example` | **Hammad** | Read-only | Dependency additions (`zod`, etc.) and security headers require Leader approval. |
| `types/**` (shared API/DTO/domain contracts) | **Hammad** (co-authored with Ziyad & Dzaki) | Propose via PR | Contract changes must be agreed before both sides code against them. |
| `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/**` | **Hammad** | Append progress/notes via PR | Keep docs synchronized whenever routes, schemas, APIs, or decisions change. |
| Legacy UjianKu routes (`app/exam/**`, `app/dashboard/**`, `components/exam/**`, `components/result/**`, `lib/exam/bank.ts`, `lib/exam/select.ts`, `lib/exam/store.ts`) | **Hammad** (stability owner) | Do not break | Preserve classic practice behavior; Ziyad integrates via adapter (`lib/assessment/`). |
| `lib/ai/**`, `lib/adventure/**`, `lib/assessment/**`, `lib/classroom/**`, `lib/progression/**`, `lib/jobs/**`, `lib/exam/material.ts` | **Ziyad** | Read-only | All AI prompts, Zod validators, scoring, XP ledger, streak, and adaptation logic live here. |
| `app/api/adventures/**`, `app/api/generations/**`, `app/api/learning-contexts/**`, `app/api/activities/**`, `app/api/classes/**`, `app/api/issues/**`, `app/api/me/**`, `app/api/materials/**`, `app/api/internal/jobs/**` | **Ziyad** | Read-only | Every mutation uses `10_API_CONTRACTS.md` envelope, Zod validation, Hammad's `lib/authz`, and transactional DB writes. |
| `hooks/eduhub/**`, `tests/**`, `scripts/seed-eduhub.ts` | **Ziyad** | Dzaki consumes `hooks/eduhub/**` | Ziyad exposes typed client hooks/fetchers so Dzaki stays focused on UI/UX. |
| `app/globals.css` (EduHub tokens), `components/eduhub/**`, `public/eduhub/**` | **Dzaki** | Read-only | Original tokens, mascot SVGs, map art, player UI, cards, modals, empty/loading/error views. |
| `app/page.tsx`, `app/learn/**`, `app/teacher/**`, `app/settings/**` (presentation & layout) | **Dzaki** | Ziyad wires server data loaders / actions if needed | Keep business logic, SQL, and answer keys out of client components. Wire UI to Ziyad's typed hooks/APIs. |

### Boundary Violation Rule (For Humans & AI Agents)

If Ziyad's task needs a UI tweak or Dzaki's task needs an API change or DB column:
1. **Do NOT edit the other teammate's files directly.**
2. Write a concise **Handoff Note** specifying: target owner, file path, exact contract/field needed, and why.
3. Let the owning teammate (or Hammad during integration) make that edit in their branch.

---

## 4. Mandatory Skills & Anti-Slop Stack

Every member and every AI agent working on EduHub MUST follow the standards from these 7 repositories:

| Repository | Primary Users | What It Enforces |
|---|---|---|
| [sukirman1901/frontend-expert](https://github.com/sukirman1901/frontend-expert) | **Dzaki**, Hammad | Clean frontend architecture, component composition, responsive layout discipline, performance hygiene. |
| [heydamir/unslop](https://github.com/heydamir/unslop) | **All 3** | Remove generic AI boilerplate, template fillers, dead code, unnecessary abstractions, and sloppy copy. |
| [miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) | **Dzaki** (Delivery Gate), Hammad | Craftsmanship Standard (`C-1`–`C-5`), Hard Gates (`R-02`, `R-03`, `R-17`, `R-18`, `R-23`–`R-28`, `R-32`–`R-40`), Purpose-Gate (1-line written reason per visual choice), Three Dials (`ENERGY`, `RHYTHM`, `MOTION`). |
| [anthropics/skills](https://github.com/anthropics/skills) | **All 3** | Structured skill execution, high-craft artifacts, explicit verification, clean documentation. |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | **Dzaki** | High-craft visual hierarchy, deliberate typography, tactile micro-interactions, accessible UX flows. |
| [obra/superpowers](https://github.com/obra/superpowers) | **Ziyad**, **Hammad**, Dzaki | Spec-first planning, TDD, systematic debugging, small vertical slices, evidence-based verification before claiming done. |
| [mattpocock/skills](https://github.com/mattpocock/skills) | **Ziyad**, **Hammad**, Dzaki | Strict TypeScript, clean discriminated unions, boundary validation, zero `any` leaks, sharp tests. |

---

## 5. Anti-Slop Quality Bar (Non-Negotiable)

### 5.1 Frontend & UI Anti-Slop (Dzaki + Hammad Review)

EduHub must feel **crafted by a real product designer**, never like an AI landing-page template:

- **Declared Design Dials (`anti-slop` Part 3):**
  - **Student Adventure & Landing:** `ENERGY 2–3` (playful explorer, tactile buttons, celebratory milestones) / `RHYTHM 2` (varied section composition, never repetitive copy-paste card grids) / `MOTION 2` (150–350ms purposeful transitions, one brief completion burst, full `prefers-reduced-motion` fallback).
  - **Teacher Studio & Class Dashboard:** `ENERGY 1` (calm, scannable, efficient — zero gamified teacher XP) / `RHYTHM 1–2` / `MOTION 1` (subtle hover/focus transitions only).
- **Hard Gates (Instant PR Rejection if Violated):**
  1. **Zero dead controls:** Every button, tab, filter, link, and modal must work end-to-end or be removed.
  2. **Zero fabricated data or buzzwords:** No fake counters (`"< 5s Generate AI"`, `"10K+ students"`), no fake testimonials, no `"AI Powered / Revolutionary / Next Generation / Seamless"` fluff, no em-dash (`—`) filler copy in UI text.
  3. **Original identity:** Original SVG **Pip** mascot and **Cyber City** world art only. Never clone Duolingo layouts/assets, generic SaaS bento-grid templates, neon purple-pink glow soup, or stacked glassmorphism + dot-grid + orb clichés.
  4. **All UI states designed:** Every data screen ships **Loading**, **Empty**, and **Error/Retry** states.
  5. **Accessibility built in:** WCAG AA contrast (`4.5:1` text, `3:1` large/controls), `>= 44px` mobile tap targets, visible keyboard focus, `Escape` closes modals, tap-to-pair + keyboard Matching (never drag-only), `aria-live` feedback, `prefers-reduced-motion` respected, no horizontal overflow at `360px`–`1440px`, pinch-zoom enabled.
  6. **One-line design rationale:** In PR descriptions, Dzaki notes a 1-line purpose for major color, layout, motion, and illustration decisions.

### 5.2 Backend, AI & Feature Anti-Slop (Ziyad + Hammad Review)

- **Strict TypeScript & Zod Boundaries:** Validate every API input and every Gemini JSON output with strict schemas rejecting unknown fields. No silent `as any` casts on untrusted payloads.
- **Zero Fake Async or Silent Failure:** Never use fire-and-forget promises in serverless handlers. Never silently publish unverified AI items or silently truncate >40k char uploads.
- **Server Authority & Isolation:** Compute scores, XP, streaks, topic evidence, and authorization strictly on the server inside DB transactions (`dbTx`). Never leak answer keys or teacher drafts in student DTOs, HTML, or logs.
- **Clean Code Hygiene:** No generic AI-narration comments (`// validate input`, `// return response`), no duplicated scoring/exam engines when an adapter fits, no unused helpers.
- **Proof Over Claims:** Every feature PR includes automated unit/integration tests covering happy path, invalid input, concurrency/idempotency, and cross-user denial.

### 5.3 Leader & Integration Gate (Hammad)

- Merge to `main` ONLY when: `npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run build` all pass cleanly, ownership boundaries are intact, and manual click-through verifies every new interactive element.
- Keep `docs/IMPLEMENTATION_PROGRESS.md` and `docs/15_DECISIONS_OPEN_QUESTIONS.md` current after every slice.

---

## 6. Slice-by-Slice Task Division (P0 Roadmap)

| Slice | Gate | Hammad (Leader / Architect) | Ziyad (Features / Backend / AI) | Dzaki (UI/UX / Frontend / Motion) |
|---|---|---|---|---|
| **Slice 0: Prep & Security Baseline** | G0 | Merge UjianKu baseline into repo; patch critical/high CVEs (`next`, `next-auth`, `drizzle-orm`); add `zod`; configure security headers in `next.config.ts`; fix `eslint.config.mjs` & `manifest.json`; add transactional Neon `Pool` (`dbTx`); define shared DTOs in `types/`. | Fix `lib/exam/material.ts` XML `\s` regex bug, true decompressed byte cap, control-char stripping, segmented extraction (`segments`), and explicit truncation notice; build `GET/DELETE /api/materials`. | Fix `app/layout.tsx` viewport zoom lock (`userScalable`); migrate fonts cleanly (no render-blocking `@import`); audit & define EduHub semantic CSS tokens + `prefers-reduced-motion` rules in `app/globals.css`. |
| **Slice 1: Foundation & Seeded World** | G0→G1 | Author additive migrations `0006`–`0008`; implement `lib/authz/` DB-backed `user_capabilities` & class membership guards; update `proxy.ts` routes + IP login rate limit; verify legacy `/exam/*` & `/dashboard`. | Build `GET/PATCH /api/me/preferences`, `GET /api/me/rewards`, and idempotent local demo seed script (`scripts/seed-eduhub.ts` matching `14_CONTENT_DEMO.md`: Teacher Rina, Nara, Bima, Outsider, Cyber City). | Craft original SVG **Pip** mascot (5 expression states) & **Cyber City** map art in `public/eduhub/`; build `components/eduhub/` primitives (`AdventureButton`, `WorldCard`, `ProgressBar`, `RewardPill`, `Empty/Error`); build Landing (`/`), Student Shell (`/learn`), and `/settings`. |
| **Slice 2: Dynamic Adventure Generation & Map** | G1 | Review job schema/indexes, quota env flags (`EDUHUB_GENERATION_ENABLED`), and security of `POST /api/internal/jobs/run` (`JOB_RUNNER_SECRET`). | Implement durable `generation_jobs` state machine (lease/retry/cancel/stage runner), Gemini structured adventure pipeline (outline DAG → lessons → practice/challenge/reserve items → Zod + blind verifier + `sourceRefs`), draft edit/activate APIs, typed hooks (`hooks/eduhub/`), and fake-Gemini CI tests (`T04`–`T08`). | Build Create Adventure flow (`/learn/new`), real-stage Generation Status screen (`/learn/generations/[id]`), Draft Preview/Inspect screen, and Interactive World Map (`/learn/adventures/[id]`: SVG path + real HTML node buttons + accessible list view). |
| **Slice 3: Player, Adaptation & Final Challenge** | G2 | Review transactional submit locks, zero-key-leak DTO audit, and Final Challenge backward-compatibility with classic `lib/exam/`. | Implement `POST /api/learning-contexts/:id/sessions`, transactional `POST /api/activities/:id/submit` (MCQ/T-F/Matching scoring, `node_progress`, `topic_evidence`, unique `xp_ledger`, local-day `learning_days`), deterministic recovery engine (`POST .../recovery`), UjianKu Final Challenge adapter (0-essay 100%-PG fix + server hydration + reconciliation), tests (`T01`–`T03`, `T09`–`T14`). | Build distraction-free `PlayerShell` (`/learn/adventures/[id]/play/[nodeId]`) for Lesson, MCQ, T/F, and keyboard/tap `MatchingBoard`; build `FeedbackPanel` (`aria-live`), `CompletionPanel` (celebration honoring reduced motion), Challenge themed shell, and Results + Comeback Mission UI (`/learn/adventures/[id]/results`). |
| **Slice 4: Lightweight Teacher Studio** | G3 | Audit tenant isolation matrix (outsider ID swap, revoked member, teacher blocked from private student data), invite-code hashing/rate limits, and deletion/archive policy. | Build Classroom APIs (`POST/GET /api/classes`, hashed invite rotate/join, `POST .../publications` with `expectedRevision` freeze, `POST .../start`, scoped `GET .../progress` with real denominators, member revoke, archive, `POST /api/issues`, `DELETE /api/adventures/:id`), tests (`T15`–`T21`, `T25`, `T28`). | Build calm Teacher Studio (`/teacher`), Create Class & Invite Code UX, Student Join Class (`/learn/classes`), Split-view Draft Reviewer & Item Editor (`/teacher/adventures/[id]/review` with desktop 2-col & mobile tabs), and Class Progress Dashboard (`/teacher/classes/[id]`). |
| **Slice 5: Polish, Accessibility, QA & Demo** | G4 | Run full release gate (`tsc`, `lint`, `test`, `build`), verify security matrix & `npm audit`, execute budgeted live Gemini smoke test, finalize `IMPLEMENTATION_PROGRESS.md`, `15_DECISIONS_OPEN_QUESTIONS.md`, and IDN Fest pitch/demo runbook. | Harden edge cases, concurrency/load checks, fixture evals (`10` synthetic sources incl. prompt-injection fixture), document measured latency/token stats. | Execute `anti-slop` Delivery Gate across `360/390/768/1024/1440px`, contrast audit, keyboard-only & screen-reader walkthrough, micro-interaction polish, capture real implementation screenshots for demo. |

---

## 7. Git Branching & PR Protocol

```mermaid
flowchart TD
  M["main (protected, always builds)"] --> BH["feat/hammad-slice-0-foundation"]
  M --> BZ["feat/ziyad-adventure-pipeline"]
  M --> BD["feat/dzaki-design-system-map"]

  BH --> Check["Checks: tsc + lint + test + build"]
  BZ --> Check
  BD --> Check

  Check --> Review["Hammad Review: Ownership + Anti-Slop + Security"]
  Review --> Merge["Squash or Merge to main"]
```

### Branch Naming
- Hammad: `feat/hammad-<topic>`, `fix/hammad-<topic>`, `chore/hammad-<topic>`
- Ziyad: `feat/ziyad-<topic>`, `fix/ziyad-<topic>`
- Dzaki: `feat/dzaki-<topic>`, `fix/dzaki-<topic>`

### Commit Convention
Use concise Conventional Commits:
- `feat(adventure): add durable generation job lease claiming`
- `feat(ui): build accessible tap-to-pair matching board`
- `fix(material): escape whitespace regex in docx/pptx xml parser`
- `docs(workflow): update slice progress and open decisions`

### PR Checklist (Required Before Hammad Merges)
- [ ] Only touched files owned by the PR author (or explicitly approved by Hammad).
- [ ] Zero slop: no dead controls, no fake data, no generic AI copy/gradients, no unvalidated JSON.
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test`, and `npm run build` pass.
- [ ] New UI states (loading, empty, error) and mobile `360px` / keyboard navigation checked (for UI PRs).
- [ ] Authorization, input validation, and negative tests included (for backend PRs).
