# 04 — UI/UX, navigation & system flows

## Information architecture (proposed routes; adapt to actual repo)

| Route | Purpose | Access |
|---|---|---|
| `/` | Landing, sample journey, create CTA | Public |
| Existing auth routes | Login / register / OAuth | Public |
| `/learn` | Student home: continue, class worlds, personal library | Auth |
| `/learn/new` | Choose source/topic, learning preferences | Auth |
| `/learn/generations/[id]` | Job status, retry, preview | Owner |
| `/learn/adventures/[id]` | Personal/class journey map (resolve authorized context) | Owner/member |
| `/learn/adventures/[id]/play/[nodeId]` | Focused activity player | Owner/member |
| `/learn/adventures/[id]/results` | Progress, recovery recommendations | Owner/member |
| `/learn/classes` | Join code, enrolled classes | Auth |
| `/teacher` | Teacher Studio, recent drafts/classrooms | Teacher |
| `/teacher/classes/[id]` | Class progress and published worlds | Teacher owner |
| `/teacher/adventures/[id]/review` | Draft editor, source, publish | Owner |
| `/settings` | Profile, privacy, sound, motion | Auth |
| Existing `/exam/*`, `/dashboard` | Classic UjianKu routes; link from Learn | Existing policy |

Routes are conceptual, not assertions of current implementation. Do not break deep links or route middleware. If using a shared journey URL, include explicit context/assignment ID and verify it maps to the pinned version and user's membership. Don't resolve ambiguous personal/class contexts by guessing.

## Screen-by-screen spec

| Screen | Layout / primary CTA | Key states |
|---|---|---|
| Landing | Hero with original explorer, short animated journey preview, 3-step explanation, start learning / teacher entry, link to classic practice | No login required for overview, static fallback, visible focus |
| Learn home | Continue adventure hero, XP/streak compact, personal/class journeys, quick create; nav Journey, Library, Classes, Profile | New learner empty state with example; resume from progress; no class required |
| Create adventure | Step 1 source (topic/file/owned extracted material); step 2 level/language; step 3 preview generate and cost-free quota notice | Unsupported type, extraction error, over limit, cancel/back, duplicate click prevented |
| Generation | Friendly mascot + actual status steps, estimated stages rather than fabricated percent/time, leave-and-return supported | queued, running, validation, retryable error, terminal failure, ready |
| Review draft | Map preview, ordered topic cards, source references, activity editor, quality warnings, activate/publish CTA | Invalid item blocking, stale revision, unsaved edit confirm, review acknowledgment for teachers |
| World map | World banner, chapter progress, winding path of nodes with short labels, continue sticky CTA, recovery side mission | New/ongoing/completed/review-needed; list alternative; no hidden lock; show why next |
| Player | Focus mode: close/back, compact progress, question or lesson, keyboard/touch options, primary check CTA | idle/loading, selected, submitting, correct/incorrect feedback, retry error, completion |
| Challenge | Existing exam UI with themed shell if compatible, timer, navigation, final submit confirmation | expired, submit in flight, resume, finalized; no keys until finalization |
| Results | Clear score/attempt count, topic observations, XP earned, recommended recovery, return map | Insufficient evidence shown explicitly; no grade claim; review choice |
| Teacher home | Clean studio, primary Create adventure, class cards, drafts needing review | No classes, no drafts, invite setup, generation errors |
| Teacher review | Split source/topics and preview; mobile tabs; edit question and explanation, publish dialog | Stale revision, invalid key, no class, confirm exact reviewed revision |
| Class dashboard | Class title, join code rotate, assignment list, completion counts, topic aggregate and roster status | No joins, no attempts, archived publication, insufficient evidence |
| Profile/settings | Preferences, personal data deletion options, classic practice link | Confirmation, retention notice, success/error; no punitive notifications |

### Student nav
Desktop compact sidebar (Journey, Library, Classes, Profile), optional top XP/streak and settings. Mobile bottom nav for the same core 4 entries; player hides nav to reduce distraction. Avoid both navs simultaneously in tab order. Classic practice lives in Library and a visible quick action, not buried. Teacher workspace uses distinct neutral header/navigation: Home, Adventures, Classes. No fake gamified teacher XP.

## Flow A — Independent creation

```mermaid
flowchart TD
  A[Learn home] --> B[Choose topic or upload]
  B --> C[Validate source and quota]
  C -->|valid| D[Queue generation]
  C -->|invalid| B
  D --> E[Validate draft]
  E -->|failed| F[Retry or edit input]
  F --> B
  E -->|ready| G[Preview AI-generated draft]
  G --> H[Activate immutable revision]
  H --> I[Open journey map]
  I --> J[Play a node]
  J --> K[Persist answer and evidence]
  K --> L[Feedback and next recommendation]
  L --> I
```

## Flow B — Teacher distribution

```mermaid
flowchart TD
  A[Teacher creates class] --> B[Invite code]
  B --> C[Students join]
  A --> D[Teacher supplies source]
  D --> E[Generate draft]
  E --> F[Review every shared activity]
  F -->|needs correction| G[Edit and revalidate]
  G --> F
  F -->|approved exact revision| H[Publish to owned class]
  H --> I[Member opens published world]
  I --> J[Activity attempts and evidence]
  J --> K[Class-scoped aggregate]
  K --> L[Teacher views progress]
```

No class-world activation until a teacher publishes. Edits after publication create a new revision and assignment; historical attempt links remain intact. Join codes are not authorization for attempts after membership ends.

## Flow C — Adaptation

```mermaid
flowchart TD
  A[Scored response] --> B[Update topic evidence]
  B --> C{Enough evidence?}
  C -->|no| D[Collect more observations]
  C -->|yes| E{Below review threshold?}
  E -->|no| F[Continue normal path]
  E -->|yes| G[Find fresh approved or private generated item]
  G --> H[Offer recovery mission and explain why]
  H --> I[Student chooses practice or continues]
  I --> B
```

Use policy and logic in 07, not an LLM deciding the grade. Recovery item unavailable: offer existing lesson/approved review or state not available. No hidden generation for every click.

## UI copy examples (ID-first)

- Start: “Ubah catatanmu jadi petualangan belajar.” / “Mulai petualangan”.
- Incorrect: “Hampir! Yuk, lihat kenapa.” Never mock the learner.
- Recovery: “Kamu masih sering keliru di DNS. Coba misi singkat ini.” If evidence small: “Kita butuh beberapa latihan lagi untuk mengenali topikmu.”
- Generation failed: “Materi belum berhasil diproses. Coba lagi atau pilih materi lain.”
- Teacher: “Tinjau 8 aktivitas sebelum dibagikan.” State remaining count from data.
- Empty class: “Belum ada siswa yang bergabung. Bagikan kode kelas.”

## Interaction and accessibility

All important actions keyboard accessible, touch targets ideally 44px, visible focus, live region for async progress and feedback, no color-only status, alternative list for graph and matching. Do not rely on dragging, audio, animation or hover. Screen readers read node title, state and action; decorative art hidden. Respect browser preference and explicit reduced-motion toggle. Preserve draft/attempt progress on safe navigation; confirm only destructive actions or final submission. Use skeletons only for data actually loading; provide retry and empty states.
