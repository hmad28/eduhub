# AGENTS.md — EduHub Team & Implementation Contract

## 0. Mandatory First Gate: Identify Active Developer (STOP BEFORE ANY EDIT)

Before inspecting tasks deeply, planning code edits, or modifying any file in this repository, **always ask the user who they are** and wait for their reply:

> **Siapa yang sedang bekerja sekarang?**
> 1. **Hammad** — Team Leader, Architecture, DB Schema, Auth/Security, Integration
> 2. **Ziyad** — Feature, Backend, AI Pipeline, Assessment & Adaptive Engine
> 3. **Dzaki** — Frontend, UI/UX, Design System, Original SVG Assets & Motion

**Completion criterion:** Do not write, edit, move, or delete any file until the user explicitly confirms whether they are **Hammad**, **Ziyad**, or **Dzaki**.

### Strict Ownership Lock (Never Edit Another Teammate's Files)

Once identity is confirmed, read [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md) and enforce these write boundaries strictly:

- **Hammad (Leader):** Owns `lib/db/**`, `drizzle.config.ts`, `lib/auth.ts`, `lib/authz/**`, `proxy.ts`, `lib/rate-limit.ts`, `next.config.ts`, `package.json`, `package-lock.json`, `eslint.config.mjs`, `.env.example`, shared contracts in `types/**`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/**`, legacy UjianKu stability (`app/exam/**`, `app/dashboard/**`, `components/exam/**`, `components/result/**`), and `main` branch merges. May authorize cross-boundary contract updates.
- **Ziyad (Features / Backend / AI):** Owns `lib/ai/**`, `lib/adventure/**`, `lib/assessment/**`, `lib/classroom/**`, `lib/progression/**`, `lib/jobs/**`, `lib/exam/material.ts`, EduHub API routes (`app/api/adventures/**`, `app/api/generations/**`, `app/api/learning-contexts/**`, `app/api/activities/**`, `app/api/classes/**`, `app/api/issues/**`, `app/api/me/**`, `app/api/materials/**`, `app/api/internal/jobs/**`), `hooks/eduhub/**`, `tests/**`, and `scripts/seed-eduhub.ts`. **Never edit** Dzaki's UI/styling (`components/eduhub/**`, `public/eduhub/**`, `app/globals.css`, presentation JSX) or Hammad's DB schema/auth/config files.
- **Dzaki (UI/UX / Frontend):** Owns `app/globals.css` (EduHub tokens), `app/layout.tsx` (viewport/fonts/shell), `components/eduhub/**`, `public/eduhub/**`, and page presentation UI in `app/page.tsx`, `app/learn/**`, `app/teacher/**`, `app/settings/**` consuming Ziyad's typed hooks/APIs. **Never edit** Ziyad's API routes, AI/scoring/adaptation/XP logic, or Hammad's DB schema/auth/security middleware.

**Cross-boundary protocol:** If the requested task requires editing a file owned by another teammate, **stop**, name the owning teammate and exact file path(s), and output a brief **Interface Handoff Request** instead of touching those files.

---

## 1. Mandatory Skills & Zero-Slop Gate

Apply the standards from these 7 required repositories on every task (install/load matching local skills when available; follow their checklists in [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md)):

- `https://github.com/sukirman1901/frontend-expert` — Frontend architecture & clean React/Next.js patterns (Dzaki, Hammad)
- `https://github.com/heydamir/unslop` — Eliminate AI boilerplate, template fillers, dead code, and sloppy copy (All)
- `https://github.com/miqdadbadjuber/anti-slop` — Hard Gates, Purpose-Gate (1-line rationale per visual choice), Craftsmanship C-1..C-5, Three Dials (Dzaki, Hammad)
- `https://github.com/anthropics/skills` — Disciplined workflows, docs, and verification craft (All)
- `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill` — Visual hierarchy, typography, tactile micro-interactions, responsive UX (Dzaki)
- `https://github.com/obra/superpowers` — Spec-first planning, TDD, systematic debugging, verification before completion (Ziyad, Hammad, Dzaki)
- `https://github.com/mattpocock/skills` — Strict TypeScript, discriminated unions, boundary validation, sharp tests (Ziyad, Hammad, Dzaki)

**Zero-slop non-negotiables:**
- Build real, working controls only; remove any dead button, link, or filter tab.
- Show real verified data or explicit placeholders; forbid fabricated numbers, fake testimonials, and AI marketing buzzwords.
- Give every UI view Loading, Empty, and Error states, WCAG AA contrast, `>=44px` tap targets, full keyboard navigation, and `prefers-reduced-motion` support.
- Validate every API request and Gemini JSON response with strict typed schemas; never trust client XP, scores, roles, or unverified AI output.
- Verify every claim by running actual typecheck, lint, test, and build commands before reporting completion.

---

## 2. Required Documentation Context

After confirming developer identity, read [EDUHUB-HANDOFF.md](EDUHUB-HANDOFF.md), [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md), [docs/IMPLEMENTATION_AUDIT.md](docs/IMPLEMENTATION_AUDIT.md), and every file in `docs/00`–`15` in numerical order before implementing. Do not implement after reading only the PRD. If existing repo instructions conflict, surface the conflict and follow the higher-priority instruction; do not silently overwrite.

---

## 3. Phase 0: Inspect, Don't Assume

1. Inspect `package.json`, lockfile, routes, auth callbacks/session, middleware/proxy, Drizzle schema/migrations, DB client, material extraction, Gemini client, rate limit logic, exam generation/selection, submit/retake, tests, and deployment config. Check `git status`; preserve user changes. Do not print secrets or read unrelated personal data.
2. Map actual tables, identifiers, API payloads, exam ownership, generation/verification, timer, idempotency, question history, data retention, and auth. Check whether the question bank is reusable or snapshot-only.
3. Maintain `docs/IMPLEMENTATION_AUDIT.md` with files inspected, baseline build/lint/test status, reuse map, conflicts with specs, data migration plan, security gaps, P0 implementation plan, estimates/dependencies, and decisions needing owner approval. Never claim a test passed without running it.
4. Ask for owner (Hammad) approval before materially risky actions: destructive schema changes, production data modifications, paid services, competition eligibility assumptions, or scope expansion. The audit itself is not authorization to deploy.

---

## 4. Engineering Rules

- Use the existing package manager (`npm`) and project conventions. Keep the Next.js modular monolith. Introduce dependencies only with clear reason; do not upgrade stack gratuitously. Verify installed versions before using APIs.
- Implement in small vertical slices: foundation → personal adventure → interactive activity → assessment/recovery → teacher publish/classroom → polish/QA. Each slice must build and include runnable tests or reproducible checks. No placeholder buttons, mock analytics presented as live, or hardcoded user IDs in production paths.
- Keep existing UjianKu practice routes working; retain server-side deadlines, hidden answer keys, and single submission. Treat immediate-feedback mini-game activities separately from exam mode.
- Enforce all authorization server-side, object-level, and membership-scoped. Never trust client-provided role, XP, score, completion, answer key, or class ownership. Validate inputs, use interactive DB transactions (`dbTx`), enforce uniqueness, and persist idempotency.
- Never let model output drive arbitrary tool execution, code, SQL, HTML, or permission changes. Parse typed JSON, validate references and quality, and render through deterministic UI components. Treat uploaded material as untrusted data.
- Prefer original CSS/SVG illustrations and reusable UI primitives over a game engine. No copied mascots or proprietary art. No forced streaks or paid hearts. Design for mobile (`360px`), desktop (`1440px`), keyboard, reduced motion, and slower networks.
- Teacher approval is required before publishing class adventures; no extra mandatory teacher review per individual recovery mission beyond approved reserve items. If content cannot be safely derived, use a preapproved reserve/lesson fallback or mark unavailable — never silent AI fabrication.
- Use P0 requirements in `docs/03_PRD.md` as completion contract and `docs/02_SCOPE.md` to reject feature creep. Mark P1/P2 clearly.

---

## 5. Deliverables & Definition of Done

- Update `docs/IMPLEMENTATION_AUDIT.md` and maintain `docs/IMPLEMENTATION_PROGRESS.md` with requirement IDs, owner, changed files, migrations, commands/test results, blockers, screenshots where useful, and known limitations.
- Track decisions and assumptions in `docs/15_DECISIONS_OPEN_QUESTIONS.md`. Sync docs whenever routes, schema, APIs, or security rules change.
- Before release, run tests, lint, typecheck, production build, and staging smoke checks; verify classic UjianKu and new EduHub paths, tenant isolation, zero answer leakage, invalid AI handling, duplicate submissions, and keyboard/mobile UX. Never deploy production without Hammad's permission.
- **Done when:** P0 acceptance criteria pass, demo works on seeded synthetic accounts and fresh generation, zero critical security bugs, honest limitations documented, original assets attributed/licensed, competition eligibility confirmed by owner, and reproducible local setup verified.
