# 09 — Logical database design (proposed)

Do not copy table names blindly. Inspect existing Drizzle schema, IDs and constraints. Map existing `users`, `materials`, exam/question tables first. Names below describe logical entities, with `id` representing existing-compatible UUID/text. Use `timestamptz` for instants; local calendar `date` for streak. Prefer normalized relations plus bounded JSONB for typed content. All private queries scoped; no public material sharing in P0.

## Entity relationship overview

```mermaid
erDiagram
  USERS ||--o{ MATERIALS : owns
  USERS ||--o{ ADVENTURES : owns
  USERS ||--o{ CLASSROOMS : teaches
  USERS ||--o{ CLASS_MEMBERSHIPS : joins
  CLASSROOMS ||--o{ CLASS_MEMBERSHIPS : contains
  ADVENTURES ||--o{ ADVENTURE_VERSIONS : revisions
  ADVENTURE_VERSIONS ||--o{ TOPICS : defines
  ADVENTURE_VERSIONS ||--o{ NODES : defines
  TOPICS ||--o{ ITEMS : tags
  NODES ||--o{ NODE_ITEMS : includes
  ITEMS ||--o{ NODE_ITEMS : assigned
  CLASSROOMS ||--o{ CLASS_PUBLICATIONS : publishes
  ADVENTURE_VERSIONS ||--o{ CLASS_PUBLICATIONS : pins
  USERS ||--o{ LEARNING_CONTEXTS : participates
  ADVENTURE_VERSIONS ||--o{ LEARNING_CONTEXTS : pins
  CLASS_PUBLICATIONS o|--o{ LEARNING_CONTEXTS : scopes
  LEARNING_CONTEXTS ||--o{ ACTIVITY_SESSIONS : attempts
  LEARNING_CONTEXTS ||--o{ NODE_PROGRESS : tracks
  LEARNING_CONTEXTS ||--o{ TOPIC_EVIDENCE : tracks
  LEARNING_CONTEXTS ||--o{ RECOVERY_MISSIONS : recommends
  USERS ||--o{ XP_LEDGER : earns
  USERS ||--o{ LEARNING_DAYS : records
```

## Tables and constraints

| Entity | Essential fields | Keys / notes |
|---|---|---|
| existing users | id, existing auth fields | reuse; never expose password hash |
| user_capabilities | user_id, capability, granted_at, granted_by nullable | PK(user_id, capability); teacher grant policy |
| user_preferences | user_id, locale, timezone, reduced_motion, sound_enabled | PK user; timezone valid, sound default false |
| existing materials | id, owner user, extracted_text, existing metadata | inspect; ensure ownership, no raw file retained |
| source_snapshots | id, owner_id, material_id nullable, kind, title, text nullable, segments JSONB, hash, created_at | immutable scoped extraction snapshot or topic metadata; bound length, avoid unnecessary duplicate text via immutable reference if existing model permits |
| classrooms | id, owner_id, name, description, archived_at, created_at | index owner; one owner teacher P0 |
| class_invites | id, classroom_id, code_digest, expires_at, revoked_at | unique digest; one active per class via transaction/partial constraint if needed |
| class_memberships | classroom_id, user_id, role, joined_at, revoked_at | PK(classroom_id,user_id); owner teacher created atomically, revoked membership cannot access new attempts |
| adventures | id, owner_id, title, archived_at, created_at | owner index; logical family |
| adventure_versions | id, adventure_id, version_no, source_snapshot_id, state, language, theme, schema_version, revision_no, reviewed_by nullable, reviewed_at nullable, reviewed_revision nullable, created_at | unique(adventure_id,version_no); draft edits increment revision; activation/publish pin immutable |
| topics | id, version_id, key, title, objective, source_refs JSONB, sort_order | unique(version_id,key); prerequisite edge table optional with same-version validation |
| topic_edges | version_id, prerequisite_topic_id, topic_id | unique pair; validate same version and acyclic graph |
| nodes | id, version_id, topic_id nullable, kind, title, sort_order, lesson_blocks JSONB, required | unique(version_id,sort_order); challenge may have no primary topic |
| items | id, version_id, topic_id, kind, public_payload JSONB, answer_payload JSONB, explanation, source_refs JSONB, canonical_hash, verification_status, difficulty | unique(version_id,canonical_hash); public projection excludes answer/explanation before submission; use existing questions via adapter if safer |
| node_items | node_id, item_id, sort_order | PK(node_id,item_id); ensure same version; challenge separate item set |
| class_publications | id, classroom_id, version_id, published_by, published_at, archived_at | immutable version pin; unique active (classroom,version) as policy |
| learning_contexts | id, learner_id, version_id, publication_id nullable, mode, started_at, completed_at | personal unique(learner,version) WHERE publication null; class unique(learner,publication); mode CHECK; verify publication.version matches |
| activity_sessions | id, context_id, node_id nullable, recovery_id nullable, state, created_at, submitted_at, answer_payload, score_num, score_den, request_key, legacy_exam_id nullable | one node or recovery; score checked; session actor via context; exam linkage unique if applicable |
| activity_item_results | session_id, item_id, submitted_answer JSONB, score_fraction, submitted_at | PK(session_id,item_id); immutable results; fraction 0–1 |
| node_progress | context_id, node_id, first_completed_at, last_attempt_at, attempt_count | PK(context_id,node_id); completion from server |
| topic_evidence | context_id, topic_id, observed_count, correct_equiv, updated_at | PK(context_id,topic_id); cache rebuild from item results, no independent trust |
| recovery_missions | id, context_id, topic_id, item_id nullable, reason_code, state, cycle_no, created_at | index context/state; item nullable until ready; class item must be reviewed reserve in version |
| xp_ledger | id, user_id, context_id nullable, event_key, amount, local_day, created_at | unique(user_id,event_key); non-negative, append-only |
| learning_days | user_id, local_date, first_event_at | PK(user_id,local_date) |
| generation_jobs | id, actor_id, source_snapshot_id, adventure_id nullable, state, stage, attempts, lease_token, lease_until, next_run_at, request_key, input_hash, intermediate JSONB nullable, result_version_id nullable, error_code nullable, created_at, updated_at | unique(actor_id,request_key); index(state,next_run_at); bounded interim state; actor-scoped |
| issue_reports | id, reporter_id, version_id, item_id nullable, reason_code, note nullable, created_at | limit text, class ownership checked, no public feed |
| audit_events | id, actor_id nullable, action, target_type, target_id, class_id nullable, request_id, metadata_safe JSONB, created_at | no source/answer/secrets; index target/time; append only |

### Ownership invariants

- All related node/topic/item IDs belong to pinned version; enforce with composite FKs where practical or transaction-checked constraints and integration tests. Foreign keys alone do not enforce cross-version correctness.
- `learning_contexts.mode=personal` iff publication null and learner owns activated version; classroom requires active membership when creating/reading/submitting, publication pins version. Historical access after revoke governed by explicit policy (P0 deny access to class content; teacher retains class results as permitted).
- Teacher publication only when owner of class and adventure, reviewed_revision equals current revision, no invalid items, state READY or previously immutable PUBLISHED version reviewed by owner. Freeze version within same transaction. Old results never remapped to new items.
- Question/answer separation is by server projection; JSON column visibility is not a security boundary. No client direct DB access. Mini-game explanation returned after session finalization only; official/challenge key release follows legacy policy.
- Idempotency for start/submit/publish/join and reward events. Unique keys + row locks/conditional updates, not only in-memory checks. Retry same request returns result; mismatched payload with reused key returns conflict. For finalization also enforce state transition `open -> finalized` only once.

## Query/index design

Indexes on memberships(user_id,revoked_at), publications(classroom_id,archived_at), contexts(learner_id,version_id), contexts(publication_id,completed_at), sessions(context_id,created_at), item_results(item_id,submitted_at), jobs(state,next_run_at), xp(user_id,local_day), audit(actor_id,created_at). Teacher progress query starts from active roster and left joins contexts/progress; show assigned/enrolled denominator, started, completed, observed answers; no absent rows treated as zero-score. Avoid storing percentages without numerator/denominator. Use pagination for roster, history.

## Migration approach

1. Snapshot schema/DB backup and baseline tests; use staging or Neon branch if available, not prod data. Inspect existing type IDs and migration history.
2. Add new tables/nullable adapter columns and indices with reviewed migrations. Preserve existing exams, materials, accounts, history. No destructive rename/drop. Avoid filling sensitive data into new tables by default.
3. Add constraints after safe backfill if needed, transactional where compatible. Validate unique legacy associations and role default. Run migration against empty DB and copy with synthetic/authorized data.
4. Deploy feature flags off, smoke legacy, turn on staging P0, then production only with approval. Roll back code/flags before attempting schema rollback; additive schema retained until safe. Never delete user data to roll back.

## Retention / deletion

Private material/adventure deletion should remove text snapshots when no authorized references remain, cascade personal activity/evidence per policy, preserve minimally necessary reward metadata if disclosed. Published class content is pinned and may be archived instead of immediate physical removal; owner/authorized request process for deletion and redaction, do not hide retention. Job intermediate text purge after completion/failure per configured period. See 11 for proposed retention and approval requirements.
