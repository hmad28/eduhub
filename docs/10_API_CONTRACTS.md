# 10 — Proposed API contracts

Prefer existing naming conventions. These are TO-BE contracts, not claims of current routes. Server actions may wrap same services; every entry point must enforce same authorization. All JSON inputs validated; IDs opaque, pagination bounded. No arbitrary class/user role from client. Never pass secrets or answer keys through React hydration or prefetch.

## Common conventions

Success: `{ "data": ... }`. Error: `{ "error": { "code": "INVALID_INPUT", "message": "...", "requestId": "...", "fieldErrors": {} } }` with safe localized text. 400 invalid, 401 not logged in, 403 disallowed capability, 404 missing or inaccessible object (avoid enumeration), 409 stale revision/idempotency conflict, 413 oversized, 422 invalid content, 429 quota with Retry-After, 503 provider unavailable. Job creation 202; reads 200. Idempotency-Key or clientRequestId for mutations that may retry; bind key to actor/operation/request hash. Do not expose model output/error stack.

## Endpoints

| Method / path | Request / behavior | Response / access |
|---|---|---|
| POST existing material upload | multipart supported file <=10MB; keep existing endpoint/policies | material ID, extraction status/length; owner only |
| POST /api/adventures/generate | source material ID xor topic; level, grade?, language, theme, requestId | 202 jobId/status; authenticated, source owned |
| GET /api/generations/:id | poll | state, stage, safe error, resultVersionId if ready; actor only |
| POST /api/generations/:id/retry | new request key for retryable failure | 202 job; owner and quota; no repeated active jobs |
| POST /api/generations/:id/cancel | cooperative cancel | job state; owner |
| GET /api/adventures/:id/draft | version ID optional | full draft including keys only to owner/editor; no-store |
| PATCH /api/adventures/:id/draft | versionId, expectedRevision, typed edits | revision+validation; owner, mutable draft only |
| POST /api/adventures/:id/activate | versionId, expectedRevision, requestId | personal context ID; owner; valid immutable version |
| GET /api/learning-contexts | personal/class list filter + cursor | authorized summary; no keys |
| GET /api/learning-contexts/:id/map | context ID | pinned public nodes, progress and next recommendation; owner/member |
| POST /api/learning-contexts/:id/sessions | nodeId XOR recoveryId, requestId | session ID, public content, legacy challenge URL if applicable; owner/member |
| GET /api/activities/:id | session ID | public item payload or own finalized result; ownership + membership |
| POST /api/activities/:id/submit | answers keyed by item ID or lesson acknowledge, requestId | score/feedback for mini-game, XP result, updated progress; actor-scoped, idempotent |
| GET /api/learning-contexts/:id/progress | context ID | topic counts, next recommendation, completion; learner only |
| POST /api/learning-contexts/:id/recovery | topicId or recommendation ID, requestId | ready recovery ID or queued job/lesson fallback; owner/member + policy |
| POST /api/classes | name, description?, requestId | classroom ID; teacher capability, atomically owner membership |
| POST /api/classes/:id/invites/rotate | requestId, optional expiry | one new join code; owner teacher, invalidate previous |
| POST /api/classes/join | code, requestId | class membership; authenticated, code rate-limited, never grant teacher |
| GET /api/classes | membership/owner scoped | class cards; no roster for learner |
| POST /api/classes/:id/publications | adventureId/versionId, expectedRevision, reviewConfirmed, requestId | publication ID, pinned version; class owner + draft owner + validation |
| POST /api/classes/:id/publications/:pubId/start | requestId | class learning context ID; active member, not archived |
| GET /api/classes/:id/publications/:pubId/progress | cursor, limit | scoped roster completion + aggregate evidence; class owner teacher |
| POST /api/classes/:id/members/:userId/revoke | requestId | revocation; class owner; cannot revoke self via student endpoint |
| POST /api/classes/:id/publications/:pubId/archive | requestId | archived publication; owner, prevent new starts |
| POST /api/issues | versionId, itemId?, reason, note? | issue ID; authorized reader; rate limited |
| GET /api/me/rewards | none | XP total, local streak, recent entries; self |
| PATCH /api/me/preferences | locale/timezone/motion/sound | preferences; self |
| DELETE /api/adventures/:id | confirm, optional requestId | delete private or archive if published; owner, retention notice |
| POST /api/internal/jobs/run | authenticated scheduler secret, bounded batch | stage counts; not user accessible |

Existing UjianKu `/api/generate-questions`, `/api/exams/:id/submit`, retake, results and auth remain backward compatible. Exact legacy contract discovered in audit. For linked challenge finalization, persist completion/progress exactly once using adapter transaction or durable reconciliation; a failed progress update must be recoverable without regrading or double XP.

## Payload examples (proposed)

```json
{"source":{"kind":"material","materialId":"mat_123"},"educationLevel":"SMA","grade":12,"language":"id","theme":"cyber-city","requestId":"req-001"}
```

```json
{"data":{"jobId":"job_001","state":"queued","stage":"outline"}}
```

Public activity response before submit:

```json
{"data":{"sessionId":"s_001","kind":"practice","items":[{"id":"item_01","kind":"mcq","prompt":"Apa fungsi DNS?","options":[{"id":"a","text":"Menerjemahkan nama domain"},{"id":"b","text":"Mengalokasikan alamat IP otomatis"},{"id":"c","text":"Menyimpan daya listrik"}]}]}}
```

Submit request and response:

```json
{"answers":[{"itemId":"item_01","optionId":"b"}],"requestId":"req-submit-001"}
```

```json
{"data":{"sessionId":"s_001","state":"finalized","score":{"numerator":0,"denominator":1},"feedback":[{"itemId":"item_01","correct":false,"correctOptionId":"a","explanation":"DNS membantu menerjemahkan nama domain menjadi informasi seperti alamat IP."}],"xpAwarded":10,"recommendation":{"topicId":"topic_dns","reason":"incorrect_response","kind":"optional_review"}}}
```

Examples use fictional IDs. Feedback keys only after mini-game submission, never for active final challenge. Matching answer array must contain each left key once and distinct valid right keys; validate completeness. Unknown fields rejected. Lesson acknowledge does not accept score or XP. Final challenge accepts legacy contract only. Teacher draft endpoint has full privileged payload; public DTOs separate and explicitly allowlisted.

## Concurrency / status rules

- Start retry returns same session with same request ID; intentionally repeat uses new request ID. Restrict open-session duplication if appropriate.
- Submit row lock or atomic compare-and-set; transaction writes item results, node progress, evidence and reward. Same finalized answer returns stored result; conflicting duplicate answer returns 409 or stored immutable result with clear status; document choice in audit.
- Publish uses exact expectedRevision, review confirmation bound to revision, transaction freeze and publication creation; stale state 409. Rotate invite invalidates old code atomically.
- Class revoke immediately denies protected object access, even with cached session token; archive prevents new start, active attempt policy in 15.
- All list responses use bounded limit (default 20, max 100), opaque cursor, deterministic sort. No user-controlled SQL or arbitrary sort fields.
