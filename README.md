# EduHub

> **Every lesson is a new adventure.**

EduHub evolves **UjianKu** into a playful, structured learning adventure platform with a lightweight classroom layer. Upload a study document (PDF, DOCX, PPTX) or pick a topic to generate a validated, interactive learning journey, complete short activities with instant explanations, take a server-scored final challenge, and receive targeted **Comeback Missions** based on real response evidence.

> **Current Status:** Phase 0 Architecture & Codebase Audit complete ([docs/IMPLEMENTATION_AUDIT.md](docs/IMPLEMENTATION_AUDIT.md)). Product specs (`docs/00`–`15`), team ownership rules, and anti-slop AI agent contracts are live. Application code integration begins in **Slice 0**.

---

## Why EduHub

Static notes are easy to postpone, raw exam scores rarely tell a student what to practice next, and authoring engaging class activities takes teachers too much time. EduHub connects those steps into one verifiable pipeline without becoming a bloated school ERP:

| Mode | Entry | Review & Safety | Visibility |
|---|---|---|---|
| **Independent Learner** | Choose a topic or upload personal material (no school signup needed) | AI-generated label, source segment references, issue reporting | Private to the learner; never shared with teachers |
| **Classroom Mode** | Join a teacher's class via hashed invite code | Teacher reviews/edits exact draft revision before immutable publish | Class-scoped progress and real denominators visible to class owner |

**Core Product Boundaries:**
- Classic UjianKu practice routes (`/exam/*`, `/dashboard`) stay intact with server deadlines, hidden answer keys, and single-submission locks.
- Structured AI JSON is validated by strict schemas and rendered through deterministic React/SVG components, never raw AI HTML or executable code.
- Practice stays low-stakes: wrong answers never lock progress, XP is never shown as an official academic grade, and there are no paid hearts or coercive streaks.

---

## System Architecture

```mermaid
flowchart TD
  User["Student / Teacher Browser"] --> NextUI["Next.js 16 App Router UI"]
  NextUI --> API["Route Handlers & Server Actions"]
  API --> Authz["NextAuth v5 + DB Capability & Class Guards"]

  Authz --> AdvSvc["Adventure, Classroom & Progression Services"]
  Authz --> ExamAdp["UjianKu Assessment Adapter"]

  AdvSvc --> DB["Neon PostgreSQL + Drizzle ORM (dbTx Pool)"]
  ExamAdp --> DB
  AdvSvc --> Jobs["Durable generation_jobs Table (Lease Locks)"]

  Jobs --> Runner["Authenticated Job Stage Runner"]
  Runner --> Gemini["Gemini Structured JSON Generator"]
  Gemini --> Verify["Zod Schema + DAG + Blind Key Verification"]
  Verify --> DB
```

---

## Adaptive Learning & Comeback Loop

```mermaid
sequenceDiagram
  actor S as Student
  participant UI as Activity Player
  participant API as Server API (dbTx)
  participant DB as PostgreSQL
  participant T as Teacher Dashboard

  S->>UI: Submit answer (MCQ / T-F / Matching)
  UI->>API: POST /api/activities/:id/submit (requestId)
  API->>DB: Verify ownership, lock session, score server-side
  DB-->>API: Persist item results, topic_evidence, unique XP, streak
  API-->>UI: Instant explanation + deterministic next recommendation
  alt Topic evidence >= 3 items and accuracy < 60%
    UI-->>S: Offer focused Comeback Mission (unseen vetted reserve)
  else Early evidence or doing well
    UI-->>S: Continue map path (no hard lock on wrong answers)
  end
  T->>API: GET /api/classes/:id/publications/:pubId/progress
  API->>DB: Aggregate active roster with real denominators
  DB-->>T: Started, completed, and per-topic observed counts
```

---

## Team Division & Parallel Workflow

EduHub is built by a 3-person team with strict file ownership so features, UI/UX, and architecture move in parallel without merge collisions.

| Member | Role | Owned Areas |
|---|---|---|
| **Hammad** | **Team Leader & Software Architect** | System architecture, Drizzle schema & additive migrations (`lib/db/**`), NextAuth + DB-backed authorization (`lib/auth.ts`, `lib/authz/**`, `proxy.ts`), rate limiting, security headers & CVE patches (`next.config.ts`, `package.json`), shared contracts (`types/**`), legacy UjianKu stability, PR review & `main` merges, deployment & IDN Fest demo. |
| **Ziyad** | **Feature, Backend, AI & Assessment Engineer** | Dynamic AI Adventure pipeline (`lib/ai/**`), durable job runner (`lib/jobs/**`), segmented material extraction (`lib/exam/material.ts`), deterministic scoring & Final Challenge adapter (`lib/assessment/**`), adaptive recovery & XP/streak ledger (`lib/progression/**`), Classroom & EduHub APIs (`app/api/**`), client data hooks (`hooks/eduhub/**`), tests (`tests/**`), demo seeders. |
| **Dzaki** | **Frontend, UI/UX, Design System & Motion Engineer** | Design tokens & reduced-motion CSS (`app/globals.css`), viewport/font setup (`app/layout.tsx`), original **Pip** mascot & **Cyber City** SVG art (`public/eduhub/**`), reusable UI primitives (`components/eduhub/**`), Landing (`/`), Student Adventure Map & Player (`app/learn/**`), calm Teacher Studio (`app/teacher/**`), Settings (`app/settings/**`), mobile & keyboard accessibility. |

```mermaid
flowchart LR
  H["Hammad (Leader / Architect)"] --> Contracts["DB Schema, Authz, Shared Types"]
  Contracts --> Z["Ziyad (Features / Backend / AI)"]
  Contracts --> D["Dzaki (UI/UX / Frontend / Motion)"]

  Z --> ZBranch["feat/ziyad-* (APIs, AI, Scoring, Tests)"]
  D --> DBranch["feat/dzaki-* (Tokens, SVGs, Map, Player UI)"]

  ZBranch --> Gate["Hammad Review: Ownership + Anti-Slop + CI"]
  DBranch --> Gate
  Gate --> Main["main"]
```

Full ownership rules, slice-by-slice assignments, and cross-boundary handoff rules live in [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md).

---

## AI Agent Rules & Mandatory Anti-Slop Stack

Every AI coding agent (Claude Code, Antigravity, Cursor, Codex, Gemini CLI) working in this repo MUST read [AGENTS.md](AGENTS.md) (or [CLAUDE.md](CLAUDE.md)):

1. **Identity Gate First:** Before touching any file, the agent asks who is working (**Hammad**, **Ziyad**, or **Dzaki**) and locks edits strictly to that teammate's owned paths.
2. **No Cross-Boundary Edits:** If a task requires changing another teammate's files, the agent stops and writes a short Interface Handoff Request instead of editing outside its lane.
3. **Zero AI Slop:** All code and UI must follow the 7 mandatory skill and anti-slop repositories below:

| Skill / Anti-Slop Repository | Primary Focus |
|---|---|
| [sukirman1901/frontend-expert](https://github.com/sukirman1901/frontend-expert) | Frontend architecture, React/Next.js craft, performance |
| [heydamir/unslop](https://github.com/heydamir/unslop) | Strip generic AI boilerplate, template fillers, dead code |
| [miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) | Hard Gates, Purpose-Gate (1-line rationale), Craftsmanship C-1..C-5, Three Dials |
| [anthropics/skills](https://github.com/anthropics/skills) | Structured workflows, clean documentation, rigorous verification |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Visual hierarchy, typography, tactile micro-interactions, responsive UX |
| [obra/superpowers](https://github.com/obra/superpowers) | Spec-first planning, TDD, systematic debugging, verification before completion |
| [mattpocock/skills](https://github.com/mattpocock/skills) | Strict TypeScript, clean type boundaries, sharp tests |

---

## P0 Vertical Slices Roadmap

```mermaid
flowchart LR
  G0["G0: Phase 0 Audit (Done)"] --> S0["Slice 0: Repo Merge & Security Baseline"]
  S0 --> S1["Slice 1: Foundation, Tokens & Seeded World"]
  S1 --> S2["Slice 2: AI Adventure Pipeline & Map (G1)"]
  S2 --> S3["Slice 3: Player, Recovery & Challenge (G2)"]
  S3 --> S4["Slice 4: Teacher Studio & Classes (G3)"]
  S4 --> S5["Slice 5: Polish, A11y, QA & Demo (G4)"]
```

---

## Tech Stack (Planned Monolith)

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript (`strict`)
- **Styling & Motion:** Tailwind CSS 4 + semantic CSS tokens + Framer Motion + original static SVG assets
- **Auth:** NextAuth v5 (Google OAuth + Credentials JWT) + DB-backed `user_capabilities` & class membership checks
- **Database:** Neon PostgreSQL + Drizzle ORM (additive migrations + transactional `neon-serverless` Pool)
- **Validation & AI:** Zod strict schemas + Google Gemini (`gemini-2.5-flash`) via audited structured adapters
- **Testing:** Node native test runner (`node --test`) + fake Gemini adapter + security/IDOR matrix + Playwright E2E

---

## Documentation Index

| Document | Purpose |
|---|---|
| [AGENTS.md](AGENTS.md) & [CLAUDE.md](CLAUDE.md) | Mandatory AI agent rules, Identity Gate, ownership lock, anti-slop gates |
| [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md) | 3-person task division, file ownership matrix, anti-slop checklist, Git/PR flow |
| [docs/IMPLEMENTATION_AUDIT.md](docs/IMPLEMENTATION_AUDIT.md) | Phase 0 audit of UjianKu, baseline build/test/CVE results, conflicts, migration plan |
| [EDUHUB-HANDOFF.md](EDUHUB-HANDOFF.md) | Original handoff brief and non-negotiable constraints |
| [docs/00_PRODUCT_CONCEPT.md](docs/00_PRODUCT_CONCEPT.md) | Vision, positioning, Independent vs Classroom modes |
| [docs/01_PROBLEM_VALIDATION.md](docs/01_PROBLEM_VALIDATION.md) | Problem hypotheses, personas, validation protocol |
| [docs/02_SCOPE.md](docs/02_SCOPE.md) | P0/P1/P2 scope boundaries, exclusions, release gates (G0–G4) |
| [docs/03_PRD.md](docs/03_PRD.md) | Functional requirements (`FR-01`–`FR-18`), state rules, NFRs |
| [docs/04_UX_FLOWS.md](docs/04_UX_FLOWS.md) | Routes, screen specs, user flows, Indonesian copy, accessibility |
| [docs/05_DESIGN_SYSTEM.md](docs/05_DESIGN_SYSTEM.md) | Visual identity, Pip mascot brief, tokens, component inventory |
| [docs/06_GAMIFICATION.md](docs/06_GAMIFICATION.md) | XP ledger, stars, non-punitive local-day streaks, anti-farming rules |
| [docs/07_AI_ADAPTIVE_ENGINE.md](docs/07_AI_ADAPTIVE_ENGINE.md) | AI contracts, DAG validation, blind verification, deterministic adaptation |
| [docs/08_ARCHITECTURE.md](docs/08_ARCHITECTURE.md) | Modular monolith, durable jobs, assessment adapter, deployment flags |
| [docs/09_DATABASE.md](docs/09_DATABASE.md) | Logical ER model, ownership invariants, indexes, additive migrations |
| [docs/10_API_CONTRACTS.md](docs/10_API_CONTRACTS.md) | API endpoints, response/error envelopes, concurrency & idempotency |
| [docs/11_SECURITY_PRIVACY.md](docs/11_SECURITY_PRIVACY.md) | Threat model, tenant isolation, minor privacy, retention policy |
| [docs/12_TESTING_RELEASE.md](docs/12_TESTING_RELEASE.md) | Test matrix (`T01`–`T28`), quality gates, observability, rollback |
| [docs/13_ROADMAP_COMPETITION.md](docs/13_ROADMAP_COMPETITION.md) | Sprint sequence, 3–5 min demo script, IDN Fest submission checklist |
| [docs/14_CONTENT_DEMO.md](docs/14_CONTENT_DEMO.md) | Original Cyber City Networking fixture & synthetic demo accounts |
| [docs/15_DECISIONS_OPEN_QUESTIONS.md](docs/15_DECISIONS_OPEN_QUESTIONS.md) | Architectural decisions (`D01`–`D10`) and open owner questions (`Q01`–`Q15`) |

---

## Quick Start for Teammates

```bash
# 1. Clone the repository
git clone https://github.com/hmad28/eduhub.git
cd eduhub

# 2. Create your personal feature branch (never push directly to main once coding starts)
git checkout -b feat/ziyad-slice-name   # or feat/dzaki-slice-name / feat/hammad-slice-name
```

When starting an AI coding session:
1. Ensure your AI agent loads `AGENTS.md` / `CLAUDE.md`.
2. Answer the identity prompt (**Hammad**, **Ziyad**, or **Dzaki**) before giving implementation tasks.
3. Keep every PR inside your owned paths and run the verification gate (`tsc`, `lint`, `test`, `build`) before requesting Hammad's review.
