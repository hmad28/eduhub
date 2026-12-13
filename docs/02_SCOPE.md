# 02 — Scope & prioritization

P0 = required for competition MVP; P1 = only after all P0 gates; P2 = future. Existing UjianKu functionality is maintained unless owner approves change. Scope is a ceiling, not a target for maximum feature count.

| Area | P0 | P1 / P2 |
|---|---|---|
| Auth | existing login; teacher/student workspace permissions | P1 onboarding personalization; P2 institution SSO |
| Landing | original playful identity, CTA, responsive | P1 richer motion/video |
| Adventure generation | topic or existing supported material, 3–5 topics, reviewed draft, deterministic template | P1 more world themes; P2 visual generation |
| Activities | micro lesson, MCQ, true/false, matching, final challenge | P1 sequence/fill-in/flashcards; P2 simulations/audio |
| Progression | map, completed/available/upcoming/review states, recovery | P1 optional spaced repetition |
| Gamification | XP ledger, completion stars, daily streak (non-punitive), completion celebration | P1 cosmetic unlocks/quests; P2 opt-in leaderboard |
| Teacher | create class, invite code, generate/edit/publish journey, progress dashboard | P1 duplicate classroom publication; P2 school admin |
| Independent | personal creation, play, results, practice history | P1 richer library/search |
| Legacy | existing exam generation, timing, submission, retake, stats | No rewrite unless audit requires |
| Accessibility | keyboard, contrast, screen reader feedback, mobile, reduced motion | P1 additional language if time |
| Reliability | job persistence, errors/retry, rate limits, logs, security tests, seeded demo | P1 more observability |

## Explicit exclusions

Formal school exams and lockdown browser integration; official report cards/grades; full LMS assignment workflows; HR/attendance; parent dashboard; multi-school ERP; WhatsApp; marketplace; public social content; real-time multiplayer; voice tutor; arbitrary AI-generated game code; paid currency, hearts, loot boxes; native apps; visual workflow editor; large vector DB/RAG service; mandatory AI tutor. No assumption of new Redis/VPS subscription.

## P0 release cuts (if constrained)

First cut P1/P2 and decorative complexity. Next cut matching (keep MCQ and true/false) or use a single world skin; preserve source generation, one map, practice feedback, comeback mission, and publish/progress path. Any cut to P0 must be explicitly recorded and accepted by owner, reflected in demo and PRD. Keep existing exam flow stable. Do not remove security, accessibility basics, teacher review, or error handling to gain visual features.

## MVP gates

- G0: repo audit complete; competition reuse decision recorded (can build privately before competition clearance).
- G1: personal source/topic → generated validated draft → active map → activity attempt persisted.
- G2: incorrect evidence → recovery recommendation → fresh activity → progress update, plus existing exam works.
- G3: teacher class/join/review/publish → student class play → teacher real aggregate; cross-user/class attacks fail.
- G4: original visual polish, responsive/accessibility checks, no broken actions, staging regression/QA, documented demo and limitations.

P0 targets are proposed by author, not user-approved exact requirements. Confirm scope during audit; prefer one excellent end-to-end experience.
