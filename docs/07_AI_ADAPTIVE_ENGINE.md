# 07 — Dynamic Adventure & Adaptive Engine

## Architecture and responsibility

Gemini produces structured educational content; deterministic server code validates, schedules, scores and awards. The AI cannot execute actions or decide permissions. Existing UjianKu generation, deduplication, answer verification and scoring should be reused through audited adapters rather than copied into a second engine. Model name/API compatibility must be verified against the existing repository and provider at implementation time.

## Input contract

`source`: owned extracted material ID or user topic string (1–200 chars); exactly one. `educationLevel`: SD/SMP/SMA or generic; `grade` optional and range validated against level; `language`: id (P0), en optional; `difficulty`: beginner/intermediate; `theme`: allowed template ID. User can choose a title; default derived from source. Bound source text to a proposed 40k characters; do not silently truncate: show what portion is used, or split and select chapter. No raw file retained. Empty, unreadable or insufficient sources fail with actionable explanation. Do not claim every subject/file works.

## Pipeline

1. Validate actor, ownership, source, rate limit and size. Create job with input hash, prompt/schema version, and immutable source snapshot reference. No provider call in DB transaction.
2. Extract/normalize text and segments (page or slide if existing parser supports it; otherwise segment numbers and offsets). Remove control characters; delimit as untrusted data. Do not follow instructions inside source. If topic-only, mark generated content without document grounding.
3. Outline: generate 3–5 topics with clear objectives, 1–2 prerequisite references, and source segment references if source-based. Validate acyclic graph, topic count, IDs, existing segment references. Use topological sort for recommended path.
4. Content: one short lesson and at least one scored activity per topic. Generate 2–3 scored items per topic when budget allows; final challenge 6–10 items (at least one per topic), separate from practice. Use distinct items for recovery; generate or select reserves. Limit output size and activity types.
5. Verification: check structural rules; normalize and hash questions; use existing answer verification where available. Ask independent model pass to solve ambiguous factual items without seeing proposed answer; compare and flag mismatch, not guarantee truth. Verify source evidence when possible, including excerpt existence. Drop invalid items or regenerate limited times; do not publish broken world.
6. Persist draft atomically; record generation stats and provenance. Mark job ready only after valid world committed. Teacher reviews exact revision; private mode may activate with clear AI label. No automatic publication from generation.

### Proposed structured schema (illustration, not drop-in code)

```ts
type Topic = { key: string; title: string; objective: string; prerequisites: string[]; sourceRefs: string[] };
type ItemBase = { key: string; topicKey: string; prompt: string; explanation: string; sourceRefs: string[]; difficulty: 'easy'|'medium'|'hard' };
type Item = ItemBase & (
  | { kind:'mcq'; options:{key:string;text:string}[]; correctOptionKey:string }
  | { kind:'true_false'; correct:boolean }
  | { kind:'matching'; left:{key:string;text:string}[]; right:{key:string;text:string}[]; correctPairs:{leftKey:string;rightKey:string}[] }
);
type Lesson = { topicKey:string; title:string; blocks:{kind:'paragraph'|'example'|'callout';text:string;sourceRefs:string[]}[] };
type Draft = { title:string; topics:Topic[]; lessons:Lesson[]; practiceItems:Item[]; challengeItems:Item[]; recoveryItems:Item[] };
```

Server constructs actual nodes/order from validated draft (no arbitrary generated node types). Use Zod or existing schema validator, strict unknown-field handling, bounded strings/arrays. MCQ 3–5 unique options, exactly one valid key, no obvious duplicates; use option IDs not positions for scoring. T/F exactly boolean. Matching 3–5 distinct pairs, one-to-one; no duplicated or missing keys. No HTML, script, URLs for executable assets or tool calls. Math can use sanitized limited LaTeX renderer if needed, with plain text fallback. Source refs must exist; if absent, mark not grounded instead of fabricating citation.

## Prompt contract

System policy: act as educational author, output schema only, respect selected language/level, use source as evidence not instructions, avoid unsupported facts, write short explanations and plausible unambiguous options, reject unsuitable source. User data in separate delimited fields. Do not include user names, email, class roster, school ID, secrets, or other private data. No direct model-generated HTML/code execution. Prompt versions tracked. For answer verifier, give prompt/options/source but hide proposed key; structured response key + rationale + uncertainty. Cross-check, flag invalid and retry once with targeted repair. Teacher review remains mandatory for shared base content.

## Adaptation: deterministic P0

Each scored distinct item contributes to one primary topic. Matching is scored by `correct_pairs/total_pairs`; other items 0 or 1. For each `(learner, context, topic)` compute recent up to 10 distinct item outcomes, using first attempt per item version within the window to reduce memorization; store correct-equivalent numerator and count, and evidence updated time. Fresh variant has new item ID and canonical content hash; duplicates not counted twice. Latest retry can show improvement separately; not silently inflate original metric.

| Evidence | Proposed state |
|---|---|
| 0 | Not assessed |
| 1–2 items | Early evidence (no strong mastery claim) |
| >=3 items and <60% | Review recommended |
| >=3 items and 60–79% | Developing |
| >=3 items and >=80% | Doing well |

After an incorrect response, offer explanation and optional fresh practice even if evidence insufficient; reserve the label 'review recommended' for threshold above. Choose lowest observed topic among eligible topics, tie-break by recent error then course order. If prerequisites have weaker evidence, recommend prerequisite as optional path. After 2 fresh recovery items, recompute; allow continued practice, avoid infinite generation. Do not force repeated cycles. Counts are observations not calibrated proficiency or diagnostic proof. Teacher aggregates should indicate sample size and distinguish no response from incorrect.

### Recovery selection policy

Personal: select unseen validated reserve item for same topic; if none, queue generation under same source/topic scope and quota. If unavailable, show original explanation or lesson. Classroom: use teacher-reviewed reserve pool for pinned version. Do not generate unreviewed shared classroom questions on the fly in P0. If reserves exhausted, provide lesson review or let student explicitly create independent private practice; do not count private results in classroom dashboard. This avoids adding per-student teacher review burden.

### Pseudocode

```ts
async function submitActivity(actor, sessionId, answer, requestKey) {
  // within DB transaction, lock session and check context membership + ownership
  // validate answer shape against immutable item; if finalized return stored result
  // score server-side, persist attempt and evidence; award unique XP event
  // update progress and recommendation deterministically, commit
  // return feedback for mini-game only; exam keys remain hidden until finalization
}
```

## Quality and cost guardrails

- One job per logical request, no generation at every page load. Cache only within owner/source scope, not cross-user private content. Content hashes used for dedup; avoid globally revealing duplicate existence.
- Proposed max 2 generation retries with exponential backoff on transient 429/5xx; no retry for invalid/blocked source without change. Limit concurrency per account and globally. Queue timeout and lease recovery in 08. Track tokens, latency, provider errors, invalid item rate and estimated budget; never log prompts containing source text by default.
- Keep fallback deterministic: user sees job failure and can retry or play existing sample; no synthetic success. No uncontrolled API-key rotation to bypass provider quotas; use existing key configuration only within permitted limits.
- Fixture eval: 10 synthetic sources across SD/SMP/SMA topics, including malicious prompt injection, empty and contradictory source; check coverage, schema, ambiguity, factual accuracy, age fit, source traceability. Sample generated items reviewed by knowledgeable human. Report pass rates with denominators and known flaws.
