# 12 — Testing, quality gates & release

## Test strategy

Audit existing tooling first; choose compatible unit/integration/E2E runners. Use isolated test DB and deterministic fake Gemini adapter for normal CI, plus explicitly budgeted live-provider smoke. Do not require real student data. Seed repeatable fictional teacher/student/outsider accounts and one original source. Use separate credentials, reset fixtures safely. Test existing routes before refactor to establish baseline.

| Test ID | Scenario | Expected |
|---|---|---|
| T01 | Legacy guest/login practice generate → submit → retake | Existing policy and results unchanged |
| T02 | Refresh legacy/challenge exam | Deadline unchanged, answers policy unchanged, no keys |
| T03 | Concurrent legacy/challenge submit | One grading result; progress reconciles once |
| T04 | Unsupported/oversize/empty/malformed file | Safe rejection, no source/job ghost |
| T05 | Valid source → generation | Job durable, validated 3–5 topics, playable draft |
| T06 | Invalid model JSON, cyclic graph, missing key/source ref | Reject/repair bounded, never publish invalid draft |
| T07 | Provider timeout/429/5xx, worker crash | Backoff/lease recovery, terminal error after limit; no double draft |
| T08 | Duplicate generation request, retry after timeout | Same logical job, no duplicate charge/work beyond safe retries |
| T09 | Activate personal draft and play MCQ/T-F/matching | Correct scoring, feedback, persisted map |
| T10 | Refresh/resume finalized mini activity | Same result, no XP duplication |
| T11 | Concurrent activity submissions | One immutable result, one reward, evidence consistent |
| T12 | Topic evidence 0/1/3 items and score thresholds | Correct labels, sample size; no false mastery |
| T13 | Recovery after wrong answer, reserves exhausted | Fresh variant; safe lesson fallback or private job only |
| T14 | XP/streak timezone boundaries and duplicate date | No duplicate award/day, no blocked learning |
| T15 | Teacher create class, rotate invite, learner join twice | Owner/learner roles correct, old code invalid, membership unique |
| T16 | Publish unreviewed/stale/invalid draft | Rejected; reviewed exact revision accepted |
| T17 | Edit after publish | New revision, prior attempts pinned |
| T18 | Class progress with no attempts and mixed results | Accurate denominators, no phantom zeros |
| T19 | Outsider swaps IDs and reads draft/keys | Denied; no private data or key leaks |
| T20 | Revoke class access after session started | Further protected access denied per policy |
| T21 | Teacher tries personal history / other class | Denied |
| T22 | Malicious source/HTML/zip/injection | No execution, safe failure/rendering |
| T23 | Keyboard navigation, matching, reduced motion | Full flow works without mouse or animation |
| T24 | 360/390/768/1440 viewport and slow network | No overflow, visible CTAs, clear loading/error |
| T25 | Delete private source / published archive | Correct retention behavior, no broken legacy data |
| T26 | DB migration fresh + existing fixture copy, rollback flags | Data preserved, app builds, classic remains reachable |
| T27 | Rate limits and scheduler auth | 429/denied as appropriate; no unrestricted provider calls |
| T28 | Report issue and correction | Authorized report, no public leak, version correction workflow |

## Unit suites

Schemas and graph validation; question dedup/canonical hash; MCQ/T-F/matching scoring; topic evidence window; recommendation selection; reward event key and local date; permission policy; job transitions; redacted DTOs. Include boundary values and invalid input, not only happy path.

## Integration / E2E

Real DB transaction tests for concurrent writes, unique constraints, publish freeze, class joins, context ownership, lease recovery, challenge reconciliation. E2E happy path independent and teacher/classroom, legacy regression, mobile/keyboard. For provider live smoke test one source + one invalid source; record actual latency and estimated token use. Manually inspect generated questions/source accuracy. Never claim AI correctness from schema validity alone.

## Quality checklist

- Lint, typecheck (existing script or `tsc --noEmit` as compatible), production build, tests; record exact commands/output summaries and failures.
- Review UI on real phone or browser device emulation, screenshot core states: landing, home, map, correct/incorrect, completion, draft review, class dashboard, generation error.
- Contrast, focus, accessible labels, reduced motion, no disabled button without explanation. Verify no hidden horizontal overflow, no hydration errors, no fake progress.
- Inspect network and HTML for answer keys/teacher-only content. Validate no private logs, safe error messages, feature flags.
- Check performance on cold and warm reads, slow network, generation status. Document measurements/limits, no invented SLA.

## Observability

Use structured logs: request ID, actor pseudonymous ID if needed, operation, status/error code, latency; job ID, stage, attempt, provider model, token counts if available, validation outcome. No raw prompts/materials/answers or secrets. Metrics: job success/failure, p50/p95 generation/read latency, queue depth/lease expiry, submission conflict rate, AI cost, XP duplicate prevention. Alert if failures spike, budget exceeded, or legacy errors regress; owner receives operational instructions. Do not implement a full observability vendor solely for competition.

## Release checklist and rollback

1. Owner accepts scope and unresolved decisions; competition rules separately confirmed.
2. Backup/snapshot, staging additive migration, tests on fresh and copied fixture DB. Seed synthetic demo.
3. Preview deployment with teacher/generation flags off; smoke legacy. Enable staging flags and smoke new flow, test live generation within quota.
4. Review security and screenshots, prepare known limitations. Owner approves production explicitly; deploy and apply reviewed migrations in correct order.
5. Monitor; if issue, disable new flags or revert code to known version, keep additive tables, preserve data. If destructive rollback required, consult owner and restore from verified backup only with approval.

Release blocker: unreviewed class publication, leaked keys, tenant access bug, destructive migration, broken classic exams, inability to complete demo, unsupported competition eligibility for reuse. If external AI unavailable, clearly labeled seeded demo may illustrate feature, but do not claim live generation worked. Record outstanding noncritical issues and workarounds.
