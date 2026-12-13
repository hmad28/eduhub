# EduHub — Development Handoff

**Status:** Proposed MVP specification · v1.0 · December 2026

**Product:** EduHub — Every lesson is a new adventure.

EduHub evolves the existing UjianKu project into a playful, AI-assisted learning platform with a lightweight classroom layer. Its flagship capability is the Dynamic Adventure Engine: transform a learning material into a structured, interactive journey; use assessment evidence to recommend targeted recovery missions. A teacher may publish the same journey to a class without manually designing each game. Independent learning remains available without an institution.

## Read in this order (mandatory for development agents)

| File | Authority / purpose |
|---|---|
| [AGENTS.md](AGENTS.md) | Agent instructions, audit-first process, constraints and gates |
| [00_PRODUCT_CONCEPT](docs/00_PRODUCT_CONCEPT.md) | Vision, positioning, core mechanics and differentiation |
| [01_PROBLEM_VALIDATION](docs/01_PROBLEM_VALIDATION.md) | Problems, hypotheses, research and impact measures |
| [02_SCOPE](docs/02_SCOPE.md) | P0/P1/P2, exclusions and release gates |
| [03_PRD](docs/03_PRD.md) | Functional requirements, user stories, acceptance criteria |
| [04_UX_FLOWS](docs/04_UX_FLOWS.md) | Journeys, routes, screens, states and navigation |
| [05_DESIGN_SYSTEM](docs/05_DESIGN_SYSTEM.md) | Visual identity, UI tokens, components, accessibility |
| [06_GAMIFICATION](docs/06_GAMIFICATION.md) | XP, progression, quests and healthy engagement |
| [07_AI_ADAPTIVE_ENGINE](docs/07_AI_ADAPTIVE_ENGINE.md) | AI contracts, generation, validation, adaptation |
| [08_ARCHITECTURE](docs/08_ARCHITECTURE.md) | Stack, modules, jobs, deployment and reuse |
| [09_DATABASE](docs/09_DATABASE.md) | Logical schema, ownership, indexes, migration |
| [10_API_CONTRACTS](docs/10_API_CONTRACTS.md) | Proposed API contracts, authorization and errors |
| [11_SECURITY_PRIVACY](docs/11_SECURITY_PRIVACY.md) | Threat model, controls and child/student privacy |
| [12_TESTING_RELEASE](docs/12_TESTING_RELEASE.md) | Test plan, observability, release and rollback |
| [13_ROADMAP_COMPETITION](docs/13_ROADMAP_COMPETITION.md) | Development sequence, demo, judging evidence |
| [14_CONTENT_DEMO](docs/14_CONTENT_DEMO.md) | Original sample world, gameplay and demo fixtures |
| [15_DECISIONS_OPEN_QUESTIONS](docs/15_DECISIONS_OPEN_QUESTIONS.md) | Decisions, assumptions and unresolved questions |

## Installation in the existing project

Copy `AGENTS.md` and `docs/` into the UjianKu repository, merging rather than blindly replacing existing agent instructions. Keep this README as `EDUHUB-HANDOFF.md` if the repository already has a README. Existing code and migrations are the source of truth for the AS-IS state; these docs define the intended TO-BE. The developer must inspect the repository and report conflicts before changing data or auth contracts. No source code or actual database was audited during preparation of these specifications.

## Non-negotiables

- Student experience feels like a learning adventure, not an ERP. Teachers use a simple, calm studio.
- Reuse UjianKu's exam engine, material extraction and auth where safe. No destructive rewrite or migration by default.
- A generated world is structured content rendered with deterministic UI components, not arbitrary AI-generated code or HTML.
- Practice is low stakes; incorrect answers never block learning. XP is not a grade. Private practice stays private.
- A classroom journey is reviewed and explicitly published by its teacher. AI does not decide official academic grades in MVP.
- P0 is intentionally small: one end-to-end experience that works, looks excellent, and demonstrates real adaptation.
- Competition rules, including prior-work reuse and AI disclosure, must be confirmed with organizers before submission. No dates or eligibility are assumed here.
