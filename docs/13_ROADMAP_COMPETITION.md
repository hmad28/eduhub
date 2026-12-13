# 13 — Roadmap, competition strategy & demo

## Strategy

Build a narrow, polished vertical slice. Product story: any supported learning material can become a playable journey; evidence from answers leads to a targeted next mission; a teacher can distribute it after one review. Show real working code and honest tradeoffs, not a broad LMS feature catalog. Theme alignment (provisional): exploration through subject worlds and accessible independent learning, creative AI-assisted educational authoring. Confirm actual IDN Fest category, theme, scoring, dates and requirements with organizer; this pack does not verify official guidebook or eligibility. Do not claim past UjianKu reuse is allowed without confirmation.

## Sprint sequence (relative, no fixed deadline assumption)

| Phase | Outcome | Gate |
|---|---|---|
| 0 — Audit | Repository review, baseline tests, competition rule check, decisions and data plan | G0 |
| 1 — Foundation | Design tokens, route shell, source/job schema, authz, one demo world | build + legacy smoke |
| 2 — Core adventure | Source generation pipeline, preview/activate, map, MCQ/T-F and feedback | G1 |
| 3 — Adaptation | Matching if feasible, evidence, recovery, XP/streak, legacy final challenge integration | G2 |
| 4 — Teacher slice | Class create/join, review/publish, scoped class progress | G3 |
| 5 — Polish & validation | Original assets, mobile/accessibility, tests, pilot, demo and docs | G4 |

Suggested allocation: 10% audit/foundation, 30% generation/player, 20% assessment/adaptation, 15% classroom, 25% polish/testing/pitch. Re-estimate after repo audit. No promise all features fit a deadline. Avoid simultaneous rewrites or new services. If time short, one visual world, 2 activity types, teacher minimal, no extra dashboards. Explicitly record cuts.

## Demo script (3–5 minutes, proposed)

| Segment | Action | What jury should see |
|---|---|---|
| 0:00–0:35 | Explain problem with sample PDF | Passive material, manual activity prep, score alone doesn't guide next step; hypotheses not sweeping claims |
| 0:35–1:15 | Upload synthetic source and generate | Real job status; use pre-generated version if provider slow, label honestly; show source references |
| 1:15–1:50 | Teacher review and publish to sample class | Exact revision review, no game configuration |
| 1:50–2:50 | Switch to learner, open map, play interaction | Original playful UI, instant feedback, persisted progress |
| 2:50–3:30 | Make intentional wrong answer, show recovery | Deterministic recommendation + unseen reserve item, explanation why |
| 3:30–4:15 | Complete challenge / inspect class results | Real score/progress, teacher aggregate, no manual recaps |
| 4:15–5:00 | Explain architecture, evidence, limitations | Reuse disclosed, AI validation, accessibility, privacy, results from pilot if actually collected |

Use two seeded accounts/browser profiles, synthetic class and source in 14. Prepare screenshots and local/staging fallback, distinguish demo fixtures from live data. Do not stage a false AI response. Pre-seed prior learner observations if showing threshold crossing, explicitly label setup. Try live generation once before pitch to measure latency. Ensure no secrets, real student names or answer keys on screen except teacher review intended view.

## Submission package (confirm official requirements)

- Project description: problem, target users, solution, innovation pipeline, evidence, limitations.
- Working web URL if allowed, test credentials only for synthetic demo, source repository access as required.
- Short video/demo and screenshots, original asset provenance and dependencies.
- Technical diagram, security/privacy controls, AI use and prior-work declaration as required.
- Document what is new vs existing UjianKu and dates/commits accurately. If prior code disallowed, do not disguise reuse: seek permission or build compliant original entry, then update plan.

## Suggested pitch

“EduHub mengubah materi belajar menjadi petualangan interaktif. Siswa tidak hanya melihat skor, tetapi mendapat misi latihan lanjutan berdasarkan jawaban mereka. Guru cukup meninjau satu rancangan dan membagikannya ke kelas, tanpa harus merancang game sendiri. Kami menggabungkan pembuatan konten terstruktur, assessment engine, dan adaptive progression dalam pengalaman belajar yang menyenangkan.”

No claim first-ever, anti-cheat, guaranteed learning gains, zero teacher work, or worldwide deployment. Show observed metrics from 01 only when actually measured. Competition design emphasis: one coherent interaction, original mascot, responsive motion and accessibility, genuine functioning demo.
