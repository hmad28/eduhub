# 15 — Decisions, assumptions & open questions

This is a handoff proposal based on the conversation and supplied UjianKu README. No repo, DB, live deployment, school interview, official competition guidebook, or generated assets were inspected for this pack. Do not present assumptions as verified facts.

## Proposed decisions to preserve unless audit shows conflict

| ID | Decision | Rationale |
|---|---|---|
| D01 | EduHub, playful learning adventure, light teacher studio | User wants fun Duolingo-like experience, not complete LMS |
| D02 | Reuse UjianKu existing code via adapters; preserve classic practice | Less rewrite risk, working foundation |
| D03 | Dynamic Adventure Engine + adaptive recovery are flagship | Clear end-to-end innovation, visible in demo |
| D04 | P0 private learner + class publish/review, not school ERP | Minimize teacher burden and scope |
| D05 | Teacher-reviewed reserve items for class recovery | No extra per-student approval or unreviewed class content |
| D06 | Modular monolith, Postgres jobs where viable | Avoid unnecessary server complexity |
| D07 | XP separate from evidence/grades, no punitive hearts | Healthy engagement and accuracy |
| D08 | Original explorer identity; visual references not asset sources | Differentiation and IP hygiene |
| D09 | Indonesian first, responsive web, no mobile native | Fit competition MVP |
| D10 | No public social features or formal official exam in P0 | Privacy, moderation and scope |

## Open questions (owner/agent to resolve)

| ID | Question | Default / impact |
|---|---|---|
| Q01 | Does IDN Fest allow existing project reuse, AI-generated content, exact theme/category/dates? | Block competition submission until confirmed. Keep truthful reuse disclosure. |
| Q02 | What is actual UjianKu schema, question storage, timer/retake behavior and test baseline? | Audit before coding; adapt proposed names and contracts. |
| Q03 | Can legacy engine run a fixed vetted challenge question set? | Add minimal adapter if needed; do not bypass existing security. |
| Q04 | Hosting plan supports durable job trigger/runtime? | Verify. Approve worker/queue cost if necessary; no fake background jobs. |
| Q05 | Who grants teacher capability? | Seed/explicit owner-approved invite for MVP; self-service only after privacy review. |
| Q06 | Mascot/name, colors and world art final? | Pip drone + indigo palette are creative proposals, not approved brand assets. |
| Q07 | Actual teacher and student pain points / workload? | Pilot as in 01; no proven adoption or learning improvement yet. |
| Q08 | Provider terms, retention, age restrictions, institution/guardian authorization? | Synthetic demo only until reviewed for real student data. |
| Q09 | Data retention/deletion/archive rules and support contact? | Approve before real deployment; proposed values in 11. |
| Q10 | Class archive during active session? | Proposed allow already-started member to finish if still authorized; archive denies new start; revoked member denied immediately. Confirm and test. |
| Q11 | Actual quotas, cost ceiling, model availability? | Use verified existing provider configuration and bounded caps; owner approves spend. |
| Q12 | Time budget, team size, and P0 cuts? | Re-estimate after audit; prioritize polished core over optional mechanics. |
| Q13 | Preserve raw source for teacher preview? | Default no raw file retention, use extracted text; if original viewer needed, separately approve storage/privacy. |
| Q14 | Public landing vs guest learning? | Preserve existing guest UjianKu, require auth for new saved adventure/classroom. |
| Q15 | Official exams and high-stakes assessment? | Not in MVP. Classic practice and low-stakes challenge only. |

## Change control

When audit reveals conflict, record date, ID, current spec, actual repo finding, proposed change, impact/security, owner approval if needed, files updated. Example: “D06: hosting cannot run durable jobs under current plan → approve managed queue or use bounded demo execution; no new production infrastructure without approval.” Keep decisions and implementation audit in repo. No claim that this pack is executable code, finished visual assets or verified production architecture.
