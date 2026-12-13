# 03 — Product Requirements Document

## Actors and rules

Visitor sees landing and existing guest practice as supported. Authenticated learner owns private adventures and attempts. Teacher creates classes and their drafts; same user may also learn independently. Teacher capability is explicitly granted or enabled through a safe onboarding policy (see 11/15); membership is per class, not a global permission. P0 uses no school-wide administrator. Teacher sees only class-scoped activities, not personal practice. Class participation and practice are not official assessment grades.

## Core requirements (P0)

| ID | User story / requirement | Acceptance criteria |
|---|---|---|
| FR-01 | As visitor I understand product and can start | Landing explains AI-generated adventure, demo/CTA, mobile navigation, no false claims; existing practice entry reachable |
| FR-02 | As user I authenticate and switch workspace | Existing login works; learner view default; authorized teacher can switch; role enforced on server, not just UI |
| FR-03 | As learner/teacher I provide source | Select topic or supported PDF/DOCX/PPTX <=10MB via existing pipeline; validate server-side; show extraction success/failure; no raw file retention in MVP |
| FR-04 | I generate a journey | Create durable generation job; show queued/generating/validating/ready/failed; duplicate retry does not duplicate world; source or topic traceable |
| FR-05 | I inspect draft | 3–5 coherent topics, short lessons, at least one interactive practice per topic; final challenge; label AI output; preview source references and report/edit errors; no raw model HTML |
| FR-06 | I start private journey | Owner activates valid draft without class publication; original version immutable; map and progress persist across refresh |
| FR-07 | I play mini activities | MCQ, T/F, matching with accessible alternative; server accepts only valid attempt; immediate feedback after submission; no answer keys in pre-answer payload; errors retryable |
| FR-08 | I take final challenge | Reuse UjianKu engine where audit permits; server deadline and single finalization; no feedback/keys until challenge finalization; score/summary displayed |
| FR-09 | I know what to practice next | Compute per-topic evidence from scored distinct items; show why recovery recommended; generate/select fresh activity from same approved topic scope; no hard lock for incorrect answers |
| FR-10 | I track progress | Completed nodes and review markers from persisted evidence, XP awarded once per unique eligible completion, local-day streak; no XP shown as official grade |
| FR-11 | As teacher I create classroom | Name, optional description, invite code; owner membership created atomically; can revoke/rotate code; class list scoped |
| FR-12 | As student I join classroom | Auth required; valid active code, duplicate join safe; clear success and class card; code does not grant teacher rights |
| FR-13 | As teacher I publish reviewed world | Preview all content; edit/delete/regenerate draft items; affirm review of exact revision; publish to owned class; published version cannot be modified in place |
| FR-14 | As student I play classroom world | Membership and publication checked every request; private activity isolated; progress stored per class assignment; no personal history shared |
| FR-15 | As teacher I monitor class progress | Show enrolled/started/completed, per-topic correct/attempted and review-needed indicators with denominators; only relevant class data; no fake scores for missing data |
| FR-16 | I access classic UjianKu | Existing guest/logged-in policies retained; original create/submit/retake/summary routes behave as before; navigation links to classic practice |
| FR-17 | I recover from failures | Generation failure retry, invalid source explanation, empty states, network retry, accessible loading; no infinite spinner, no ghost completion |
| FR-18 | I manage privacy | Clear source usage notice, delete personal material/adventure when allowed; class version retention explained; settings for motion/sound; report item issue |

## Behavior rules

Draft states: generating is represented by job; adventure revisions DRAFT → READY (validated) → ACTIVE (personal) or PUBLISHED (class assignment points to version) → ARCHIVED. Editing READY draft creates/increments draft revision and invalidates approval. Published or activated content immutable; correction creates a new revision, existing attempts retain previous snapshot. No silent version switching mid-attempt. Class can assign latest version as a separate publication, archive old assignment without deleting its results.

Activity session: fetch public content → submit once per session → server validation and score → feedback; refresh after success loads same result. Explicit repeat creates new session; first completion grants XP only once per context/node. Final challenge uses existing exam expiry and server-side submission; no client grade trust. Expired challenge finalizes via existing safe mechanism if available or explicit audited server reconciliation; no late answer acceptance.

Lesson completion records viewing/acknowledgment, not mastery. Adventure completion: all required learning nodes and final challenge submitted/completed (score not a hard gate); optional recovery can remain recommended. Future nodes may be suggested sequentially but learner may explore/review after starting; no punitive locks. Class progress is separate from individual account reward totals.

## Non-functional requirements

- Mobile 360px and desktop 1440px layouts, no horizontal overflow in core routes. Keyboard focus and readable contrast. Reduced-motion setting respected.
- Normal cached read target p95 < 1.5s in staging under light controlled load, excluding network/provider variability; AI work async and cancellable where practical. Report measured, not assumed performance.
- No raw files persisted for P0; text extraction limits and scoped access. AI provider receives minimal source and anonymous IDs only where required. No personal student details passed unnecessarily.
- All writes authenticated except pre-existing explicitly audited guest paths; strict schemas, authorization, idempotency and transaction handling. No external network calls within open DB transaction.
- Generation quotas and retry caps; no hidden costs; failures are reversible. Data integrity and rollback checked.

## Not required

Full LMS/ERP, official grades, chat, public leaderboards, school admin, realtime multiplayer, high-stakes proctoring. P1 requires owner prioritization after P0.
