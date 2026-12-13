# 11 — Security, safety & privacy

## Threat model

Actors: unauthenticated visitor, learner, teacher, compromised account, malicious uploaded document, untrusted AI provider response, automated abuse. Assets: source text, child/student data, auth tokens, class membership, answer keys, results, API keys and quota. Trust boundaries: browser ↔ server ↔ database/provider ↔ job runner. No client DB access or AI API keys. Treat client and AI outputs as hostile.

| Risk | Required control / test |
|---|---|
| IDOR across learners/classes | server ownership and membership for every object, deny by default; test swapped IDs across all APIs and RSC reads |
| Privilege escalation | database capability check, safe grant path, no role via profile PATCH or join code; revoked teacher cannot publish |
| Answer leakage | allowlisted student DTO, no serialized key/hidden fields, no answer in logs, cache or prefetch; test network and HTML before submission |
| Replay/race/XP farming | transaction + unique constraints + immutable sessions, server score/XP; concurrent submit test |
| Source prompt injection | untrusted source delimiters, strict typed outputs, no tool execution, validation and teacher review; malicious fixture |
| Unsafe generated content | age-appropriate generation, reject unsupported or harmful source, report/remove, teacher review before class publication |
| XSS / malicious markup | render plain text or sanitized allowlist, no dangerouslySetInnerHTML from model, CSP tested, external links controlled |
| SQL injection | parameterized Drizzle queries, validated filter/sort fields; no model SQL |
| File abuse | size/MIME/magic validation, zip decompression limits, time/memory limits, no macros/execution/external fetch, safe extraction |
| SSRF | no remote URL ingestion P0, parser external resource fetch disabled; provider endpoints fixed |
| Brute force / abuse | login protections, hashed random invite codes, per-IP/account/global rate limits, trustworthy proxy headers, safe quotas |
| AI cost exhaustion | per-user/global budgets, concurrency limits, bounded output, durable retries and emergency disable |
| Secret exposure | server env, rotate compromised keys, no client env/logs/git, separate staging secrets |
| CSRF / session misuse | same-site secure cookies, origin/CSRF protections for writes per framework, no GET mutations, auth callback validation |
| Data cache leak | no shared cache for private pages/keys; no-store on privileged responses, tenant-aware queries |
| Scheduler abuse | secret-authenticated job endpoint, rotate secret, no public runner, lease tokens |
| Dependency supply chain | lockfile, audit dependencies, no untrusted generated code, review install scripts |

## Authentication and authorization

Reuse NextAuth only after audit of password hashing, cookie/session settings, OAuth account linking, account enumeration, reset and rate limits. JWT role claims can be stale; privileged mutations check DB capability and membership current state. P0 proposed teacher mode grant: explicit owner/admin seed or approved invite; if self-service teacher signup chosen, isolate classrooms and review abuse/privacy implications. No platform admin UI required. User can simultaneously be learner and teacher, but not acquire class ownership through role alone. Teacher can access only classes they own and shared activity results. No automatic access to private practice/materials. Join codes use cryptographically secure random values (e.g. 8+ characters from unambiguous alphabet), store digest with server secret if feasible, rate-limit attempts, rotate/revoke/expire; no raw code logging. Show code once at creation/rotation or use secure authorized retrieval policy; do not require plaintext database storage.

## Student data and AI privacy

Target includes minors; avoid collecting DOB, home address, phone, school ID, parent data or location unless necessary and approved. Use minimal auth identifiers and display name. No public profiles/leaderboards, behavioral advertising, or open chat in P0. Display clear notices: what data is stored, what is shared with teacher, AI processing, reporting/deletion, limitations. For real classroom pilots obtain institution/guardian authorization where applicable; use synthetic demo accounts. Indonesian data protection and child-specific obligations need separate legal/compliance review before real deployment; no claim of legal compliance merely from this doc.

Provider data minimization: send only source text/selected excerpts and educational level, no student identity/roster or unrelated personal data. Review provider terms, data retention/training settings and age/education conditions before production. Warn not to upload confidential or personal information or copyrighted content without rights. Source text can itself contain personal information; offer guidance and redaction/deletion, do not assume extraction anonymizes it. No raw document retained by application in MVP; transient buffers cleaned and upload handling verified. No claim provider retains nothing.

## Proposed retention (owner to approve)

Private source text: until user deletion/account removal or chosen retention policy. Published class content: retained while assignment active and authorized historical retention needed; archive hides new access, deletion/redaction request supported. Failed/intermediate jobs: purge intermediate payload after terminal state, operational metadata target 30 days. Logs/audit: target 30–90 days, minimal identifiers, no source/answers; retention driven by owner requirements and applicable law. Backups may persist temporarily; explain actual backup deletion schedule. Account deletion process revokes sessions and memberships, deletes or anonymizes private content/records according to lawful retention; teacher class data handling explicitly agreed. Do not deploy with undefined deletion/contact workflow.

## Educational integrity and healthy design

Practice AI may be wrong; label generated content and distinguish teacher-reviewed version. Teacher can correct/revoke published content via new revision/archive. No accusation of cheating from activity data. No official grades from AI, no proctoring claim. No punishment for missed streak or incorrect answers. No paid hearts, loot boxes, forced notifications, shaming or manipulative engagement. Students can turn off sound and animation. Explain evidence thresholds, no definitive intelligence/proficiency labels.

## Security verification before release

Run cross-user/class matrix, revoked membership tests, concurrent submit/reward/job tests, key leakage inspection, malicious file/AI output tests, rate limit/proxy tests, XSS/CSRF tests, secret scan, dependency audit and staging backup restore. Fix critical/high issues before P0 demo deployment. If unable to perform full security review, disclose exact limits and use synthetic data/local demo only. Maintain incident response: disable generation/teacher flags, revoke compromised keys/sessions, preserve safe logs, assess exposure, notify owner and appropriate parties per applicable obligations.
