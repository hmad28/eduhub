# 06 — Gamification, progression and rewards

## Core loop

Discover source → read a micro-lesson → play a short activity → receive feedback → progress/review → complete final challenge → celebrate. Typical lesson target 1–3 min, challenge 5–10 min depending content; do not enforce arbitrary time for accessibility. XP reflects participation/completion, mastery evidence reflects observed responses. Never combine them into official grade.

## Node types and UI states

| Type | Learning objective | Completion |
|---|---|---|
| LESSON | Expose core concept and example | User acknowledges after content visible; no mastery claim |
| PRACTICE | Recall/application via MCQ/T-F/matching | Valid scored submission, correct or incorrect |
| CHALLENGE | Mixed questions across topics | Finalized server-scored exam attempt |
| RECOVERY | Revisit topic using fresh item(s) | Completed activity; update evidence |

States: available, recommended/current, completed, review suggested. Do not hard-lock access for wrong answers; optional linear guidance is not punitive. Review markers can coexist with completion. User can revisit a node and choose another topic. A published world version is fixed; recovery recommendations appear as separate side missions tied to version/context.

## Proposed deterministic reward schedule

| Event | XP | Deduplication |
|---|---:|---|
| First lesson completion | 5 | user + context + node + reward type |
| First practice completion | 10 | same key; score independent |
| First recovery completion | 10 | user + context + recommendation cycle ID; cap 1 rewarded per topic/day |
| First final challenge completion | 25 | user + context + challenge node |
| First adventure completion | 20 | user + context + world completion |

Server owns award calculation, inserted ledger entry with unique event key; XP total derived from ledger (cached only with reconciliation). Repeat attempts allowed but no repeat XP for same eligible event. Recovery reward capped to discourage farming. No XP for generating/uploading worlds, clicks or answer speed. Daily reward caps (proposed 300 XP/account/day) enforced on server if needed; don't block learning at cap. Class progress independent from reward points. If user deletes content, retain or anonymize reward history per deletion policy; don't expose deleted source.

### Stars

Completion star = one star for finishing a practice or challenge. Optional quality stars: two for >= 70% and three for >= 90% on a scored set; for very small sample show score/count rather than mastery label. Use latest or best clearly labeled, not a hidden grade. Do not require stars to progress. Lesson nodes show completion check only. Thresholds are proposals, not validated indicators of mastery.

### Streaks

One local day counted if at least one valid scored activity or completed lesson. Timezone defaults to Asia/Jakarta for demo, profile can set valid IANA zone; server derives local day from trusted timestamp. Freeze timezone changes for daily reward boundary or apply next day; document implementation. Consecutive calendar days update streak. No streak loss punishment, no pay-to-preserve, no reminder pressure. Show “Welcome back” when returning after gap. Streak zero/one handled. Unique `(user_id, local_date)` record; compute longest/current using dates and explicit today policy (yesterday still current until end of today).

## Optional P1 rewards

Daily quests from existing recommended activities, original cosmetic avatars, simple achievements (first adventure, first comeback). No currency purchase, loot boxes or competitive public ranking in P0. If later adding leaderboard: opt-in, private class only, pseudonyms, no exposure of academic scores or penalizing low usage. Require child privacy review.

## Interaction mechanics

MCQ: select one, Check, explain; T/F similar. Matching: choose term and definition, review selected pairs, submit; server compares pairs; MVP score all-or-nothing or partial by pair as defined in 07, explicitly show. Challenge uses UjianKu delayed-feedback mode. Recovery: short explanation then fresh practice; no requirement to get perfect score. Feedback tone positive but truthful; incorrect state not treated as failure of identity.

## Abuse and edge cases

Repeat network request → return existing result and award, no double count. Concurrent completion → unique constraint wins. New personal version does not permit unlimited farming: cap reward or link version family if implemented. User with no topic evidence → suggest normal next node. Timezone changes, deleted assignments, archive and account deletion tested. Progress visual animation reflects persisted state, not optimistic XP before server confirms.
