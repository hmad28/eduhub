import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { resolve } from "node:path";
import type { DraftItemDTO, PublicActivityItem, SubmittedAnswerDTO } from "../types/eduhub.ts";

const testUrl = process.env.TEST_DATABASE_URL?.trim() || "pglite://memory/z6";
const sharedUrl = process.env.DATABASE_URL?.trim();

if (testUrl && sharedUrl && testUrl === sharedUrl) {
  throw new Error("TEST_DATABASE_URL tidak boleh sama dengan DATABASE_URL bersama.");
}

process.env.Z6_PGLITE_SHIM = testUrl.startsWith("pglite://") ? "1" : "0";
register("./helpers/register.mjs", import.meta.url);
await new Promise((done) => setImmediate(done));

const { neon } = await import("@neondatabase/serverless");
const { NextRequest } = await import("next/server.js");
const { sql } = await import("drizzle-orm");
const { fakeGenerator } = await import("../lib/ai/fake.ts");

const RUN_ID = crypto.randomUUID().slice(0, 8);

const TEACHER = "70000000-0000-4000-8000-000000000001";
const NARA = "70000000-0000-4000-8000-000000000002";
const BIMA = "70000000-0000-4000-8000-000000000003";
const OUTSIDER = "70000000-0000-4000-8000-000000000004";
const TEACHER_2 = "70000000-0000-4000-8000-000000000005";
const NARA_MATERIAL = "80000000-0000-4000-8000-000000000001";
const TEACHER_MATERIAL = "80000000-0000-4000-8000-000000000002";
const TEACHER_2_MATERIAL = "80000000-0000-4000-8000-000000000003";
const SOURCE_TEXT =
  "Air mendidih pada suhu seratus derajat Celsius pada tekanan satu atmosfer. " +
  "Uap air naik lalu mengalami kondensasi menjadi tetesan saat bertemu permukaan dingin. " +
  "Siklus air meliputi penguapan, kondensasi, presipitasi, dan pengaliran kembali ke laut. " +
  "Panas matahari menggerakkan seluruh siklus ini setiap hari di permukaan Bumi. ".repeat(4);

async function bootstrap(url: string) {
  const client = neon(url);
  const dir = resolve("lib/db/migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sqlText = readFileSync(resolve(dir, file), "utf8");
    for (const part of sqlText.split(/;(?=\s*(?:\r?\n|$))/)) {
      const statement = part.replace(/^\s*--.*$/gm, "").trim();
      if (statement) await client.query(statement);
    }
  }
  for (const [id, name, email] of [
    [TEACHER, "Guru Uji", "guru.uji@eduhub.test"],
    [NARA, "Nara Ramadhan", "nara.uji@eduhub.test"],
    [BIMA, "Bima Pratama", "bima.uji@eduhub.test"],
    [OUTSIDER, "Orang Luar", "luar.uji@eduhub.test"],
    [TEACHER_2, "Guru Lain", "guru.lain@eduhub.test"],
  ]) {
    await client.query(
      "insert into users (id, name, email, created_at, updated_at) values ($1, $2, $3, now(), now()) on conflict do nothing",
      [id, name, email]
    );
  }
  for (const teacherId of [TEACHER, TEACHER_2]) {
    await client.query(
      "insert into user_capabilities (user_id, capability) values ($1, 'teacher') on conflict do nothing",
      [teacherId]
    );
  }
  for (const [id, userId, fileName] of [
    [NARA_MATERIAL, NARA, `siklus-air-nara-${RUN_ID}.txt`],
    [TEACHER_MATERIAL, TEACHER, `siklus-air-guru-${RUN_ID}.txt`],
    [TEACHER_2_MATERIAL, TEACHER_2, `siklus-air-guru2-${RUN_ID}.txt`],
  ]) {
    await client.query(
      "insert into materials (id, user_id, file_name, text_content, char_count) values ($1, $2, $3, $4, $5) on conflict do nothing",
      [id, userId, fileName, SOURCE_TEXT, SOURCE_TEXT.length]
    );
  }
  return client;
}

async function errorStatus(fn: () => Promise<unknown>): Promise<number> {
  try {
    await fn();
    return 0;
  } catch (error) {
    const status = (error as { status?: unknown }).status;
    if (typeof status === "number") return status;
    throw error;
  }
}

function answerFor(item: PublicActivityItem, draftItem: DraftItemDTO | undefined, correct: boolean): SubmittedAnswerDTO {
  if (item.kind === "mcq") {
    const correctId = draftItem?.kind === "mcq" ? draftItem.correctOptionId : undefined;
    const optionId = correct
      ? correctId ?? item.options[0].id
      : item.options.find((o) => o.id !== correctId)?.id ?? item.options[item.options.length - 1].id;
    return { itemId: item.id, optionId };
  }
  if (item.kind === "true_false") {
    const correctValue = draftItem?.kind === "true_false" ? draftItem.correct : true;
    return { itemId: item.id, value: correct ? correctValue : !correctValue };
  }
  const pairs =
    draftItem?.kind === "matching"
      ? draftItem.pairs.map((p) => ({ leftId: p.leftId, rightId: p.rightId }))
      : item.left.map((l, i) => ({ leftId: l.id, rightId: item.right[i].id }));
  if (correct || pairs.length < 2) return { itemId: item.id, pairs };
  return {
    itemId: item.id,
    pairs: pairs.map((p, i) => (i === 0 ? { ...p, rightId: pairs[1].rightId } : i === 1 ? { ...p, rightId: pairs[0].rightId } : p)),
  };
}

function buildAnswers(items: PublicActivityItem[], draftItems: DraftItemDTO[], correct: boolean): SubmittedAnswerDTO[] {
  const map = new Map(draftItems.map((i) => [i.id, i]));
  return items.map((item) => answerFor(item, map.get(item.id), correct));
}

function assertNoAnswerKey(items: PublicActivityItem[]) {
  for (const item of items) {
    const raw = item as unknown as Record<string, unknown>;
    assert.equal("answerPayload" in raw, false, "answerPayload bocor ke DTO publik");
    assert.equal("correctOptionId" in raw, false, "correctOptionId bocor ke DTO publik");
    assert.equal("correct" in raw, false, "correct bocor ke DTO publik");
    assert.equal("pairs" in raw, false, "pairs bocor ke DTO publik");
  }
}

test("Z6 integrasi database uji terpisah: T03, T08–T21, T25, T27, T28 dan fitur baru redesign", async (t) => {
  process.env.DATABASE_URL = testUrl;
  process.env.JOB_RUNNER_SECRET = "rahasia-runner-uji-z6-yang-panjang-123";
  process.env.CLASS_INVITE_SECRET = "rahasia-undangan-uji-z6-panjang-123";
  process.env.EDUHUB_GENERATION_ENABLED = "true";
  process.env.EDUHUB_TEACHER_MODE_ENABLED = "true";

  let realGeminiCalls = 0;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.includes("generativelanguage.googleapis.com") || url.includes("aiplatform.googleapis.com")) {
      realGeminiCalls += 1;
      throw new Error("Tes Z6 dilarang memanggil Gemini sungguhan.");
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const client = await bootstrap(testUrl!);
  const dbMod = await import("../lib/db/index.ts");
  const generation = await import("../lib/adventure/generation.ts");
  const runner = await import("../lib/jobs/runner.ts");
  const draft = await import("../lib/adventure/draft.ts");
  const contexts = await import("../lib/adventure/contexts.ts");
  const sessions = await import("../lib/assessment/sessions.ts");
  const classroom = await import("../lib/classroom/service.ts");
  const chat = await import("../lib/classroom/chat.ts");
  const leaderboard = await import("../lib/progression/leaderboard.ts");
  const profile = await import("../lib/progression/profile.ts");
  const award = await import("../lib/progression/award.ts");
  const rewards = await import("../lib/progression/rewards.ts");
  const evidence = await import("../lib/progression/evidence.ts");
  const history = await import("../lib/exam/history.ts");
  const issues = await import("../lib/adventure/issues.ts");
  const jobRunner = await import("../lib/authz/job-runner.ts");
  const rateLimitMod = await import("../lib/rate-limit.ts");
  const jobRoute = await import("../app/api/internal/jobs/run/route.ts");

  const baseInput = {
    source: { kind: "material" as const, materialId: NARA_MATERIAL },
    educationLevel: "SMP" as const,
    grade: 8,
    language: "id" as const,
    difficulty: "beginner" as const,
    theme: "indigo" as const,
    topicCount: 3 as const,
  };

  async function generateAdventure(userId: string, materialId: string, tag: string) {
    const input = { ...baseInput, source: { kind: "material" as const, materialId }, requestId: `z6-${tag}-${RUN_ID}` };
    const { inputHash } = await generation.findExistingJob(userId, input);
    const accepted = await generation.createGenerationJob(userId, input, inputHash);
    for (let i = 0; i < 20; i++) {
      const outcome = await runner.advanceJob(accepted.jobId, fakeGenerator);
      if (outcome === "completed") break;
      assert.notEqual(outcome, "failed", `job ${tag} gagal pada tahap ke-${i}`);
    }
    const status = await generation.getJobStatus(userId, accepted.jobId);
    assert.equal(status.state, "ready");
    assert.ok(status.resultAdventureId && status.resultVersionId);
    return { adventureId: status.resultAdventureId, versionId: status.resultVersionId };
  }

  let naraAdventureId = "";
  let naraVersionId = "";
  let naraRevision = 0;
  let naraContextId = "";
  let naraPersonalSessionId = "";
  let naraDraftItems: DraftItemDTO[] = [];
  let teacherAdventureId = "";
  let teacherVersionId = "";
  let teacherAdventureId2 = "";
  let teacherVersionId2 = "";
  let classroomId = "";
  let inviteCode = "";
  let publicationId = "";
  let naraClassContextId = "";
  let naraClassSessionId = "";
  let naraClassFirstItem: PublicActivityItem | undefined;
  let bimaClassSessionId = "";
  let bimaClassContextId = "";
  const naraClassicResultId = crypto.randomUUID();
  const bimaClassicResultId = crypto.randomUUID();

  await t.test("T05/T08: generate idempoten, konflik kunci, kuota aktif, dan kepemilikan job", async () => {
    const input = { ...baseInput, requestId: `z6-nara-generate-${RUN_ID}` };
    const { inputHash, existing } = await generation.findExistingJob(NARA, input);
    assert.equal(existing, undefined);
    const accepted = await generation.createGenerationJob(NARA, input, inputHash);
    assert.equal(accepted.state, "queued");

    const repeat = await generation.findExistingJob(NARA, input);
    assert.equal(repeat.existing?.id, accepted.jobId);
    assert.equal(
      await errorStatus(() => generation.findExistingJob(NARA, { ...input, title: "Judul lain" })),
      409
    );
    assert.equal(await errorStatus(() => generation.getJobStatus(OUTSIDER, accepted.jobId)), 404);
    assert.equal(await errorStatus(() => generation.assertNoActiveJob(NARA)), 409);

    for (let i = 0; i < 20; i++) {
      const outcome = await runner.advanceJob(accepted.jobId, fakeGenerator);
      if (outcome === "completed") break;
      assert.notEqual(outcome, "failed", `job gagal pada tahap ke-${i}`);
    }
    const status = await generation.getJobStatus(NARA, accepted.jobId);
    assert.equal(status.state, "ready");
    assert.ok(status.resultAdventureId);
    assert.ok(status.resultVersionId);
    await generation.assertNoActiveJob(NARA);
    naraAdventureId = status.resultAdventureId;
    naraVersionId = status.resultVersionId;
  });

  await t.test("T03/T09/T10/T11/T13: aktivasi, 3 jenis soal, submit konkuren, buka ulang & pemulihan", async () => {
    const naraDraft = await draft.getDraft(NARA, naraAdventureId, naraVersionId);
    naraDraftItems = naraDraft.items;
    naraRevision = naraDraft.revisionNo;
    const activated = await draft.activateAdventure(NARA, naraAdventureId, {
      versionId: naraVersionId,
      expectedRevision: naraRevision,
    });
    naraContextId = activated.contextId;
    assert.equal(
      await errorStatus(() =>
        draft.activateAdventure(BIMA, naraAdventureId, { versionId: naraVersionId, expectedRevision: naraRevision })
      ),
      404
    );
    assert.equal(
      await errorStatus(() =>
        draft.patchDraft(NARA, naraAdventureId, {
          versionId: naraVersionId,
          expectedRevision: naraRevision,
          title: "Ubah versi terkunci",
        })
      ),
      409
    );

    const practiceNodes = naraDraft.nodes.filter((n) => n.kind === "PRACTICE" && n.itemIds.length >= 2);
    assert.ok(practiceNodes.length >= 2, "minimal dua node PRACTICE untuk PG/TF dan matching");
    const nodeA = practiceNodes[0];
    const nodeB = practiceNodes[1];

    const matchPublic = {
      prompt: "Jodohkan proses siklus air dengan penjelasannya.",
      left: [
        { id: "l1", text: "Penguapan" },
        { id: "l2", text: "Kondensasi" },
        { id: "l3", text: "Presipitasi" },
      ],
      right: [
        { id: "r1", text: "Cair menjadi uap air" },
        { id: "r2", text: "Uap menjadi tetes air" },
        { id: "r3", text: "Air jatuh sebagai hujan" },
      ],
    };
    const matchPairs = [
      { leftId: "l1", rightId: "r1" },
      { leftId: "l2", rightId: "r2" },
      { leftId: "l3", rightId: "r3" },
    ];
    await dbMod.db.execute(
      sql`update items set kind = 'matching', public_payload = ${JSON.stringify(matchPublic)}::jsonb, answer_payload = ${JSON.stringify({ pairs: matchPairs })}::jsonb where id = ${nodeB.itemIds[0]}::uuid`
    );

    const [sessionA, sessionB] = await Promise.all([
      sessions.startSession(NARA, naraContextId, { nodeId: nodeA.id, requestId: `z6-nara-session-${RUN_ID}` }),
      sessions.startSession(NARA, naraContextId, { nodeId: nodeA.id, requestId: `z6-nara-session-${RUN_ID}` }),
    ]);
    assert.equal(sessionA, sessionB);
    assert.equal(await errorStatus(() => sessions.getSession(sessionA, OUTSIDER)), 404);
    assert.equal(await errorStatus(() => sessions.getSession(sessionA, TEACHER)), 404);
    assert.equal(await errorStatus(() => sessions.submitSession(sessionA, BIMA, [])), 404);

    const dto = await sessions.getSession(sessionA, NARA);
    assert.ok(dto.items.length > 0);
    assertNoAnswerKey(dto.items);
    assert.ok(dto.items.some((i) => i.kind === "mcq"));
    assert.equal(await errorStatus(() => sessions.submitSession(sessionA, NARA, [])), 400);

    const first = dto.items[0];
    const wrongGuess = answerFor(first, naraDraftItems.find((i) => i.id === first.id), false);
    const otherGuess = answerFor(first, undefined, true);
    const [checkA, checkB] = await Promise.all([
      sessions.checkAnswer(sessionA, NARA, wrongGuess),
      sessions.checkAnswer(sessionA, NARA, wrongGuess),
    ]);
    assert.deepEqual(checkA, checkB);
    const recheckDifferent = await sessions.checkAnswer(sessionA, NARA, otherGuess);
    assert.deepEqual(recheckDifferent, checkA, "jawaban pertama harus terkunci");

    const remainingAnswers = dto.items
      .filter((i) => i.id !== first.id)
      .map((i) => answerFor(i, naraDraftItems.find((d) => d.id === i.id), true));
    const xpBefore = await dbMod.db.execute<{ total: number }>(
      sql`select coalesce(sum(amount), 0)::int as total from xp_ledger where user_id = ${NARA}::uuid`
    );
    const [submitA, submitB] = await Promise.all([
      sessions.submitSession(sessionA, NARA, remainingAnswers),
      sessions.submitSession(sessionA, NARA, remainingAnswers),
    ]);
    assert.equal(submitA.scoreDen, dto.items.length);
    assert.equal(submitA.scoreNum, submitA.scoreDen - 1);
    assert.equal(submitA.scoreNum, submitB.scoreNum);
    assert.equal(submitA.scoreDen, submitB.scoreDen);
    assert.equal(submitA.xpAwarded, submitB.xpAwarded);
    assert.ok(submitA.xpAwarded > 0);
    naraPersonalSessionId = sessionA;

    const reopened = await sessions.getSession(sessionA, NARA);
    assert.equal(reopened.state, "finalized");
    assert.deepEqual(reopened.result, submitA, "buka ulang sesi selesai mengembalikan hasil tersimpan yang sama");
    const replay = await sessions.submitSession(sessionA, NARA, []);
    assert.equal(replay.xpAwarded, submitA.xpAwarded);
    assert.deepEqual(await sessions.checkAnswer(sessionA, NARA, otherGuess), checkA, "jawaban tersimpan tidak bisa diganti setelah submit");

    const xpRows = await dbMod.db.execute<{ total: number; rows: number }>(
      sql`select coalesce(sum(amount), 0)::int as total, count(*)::int as rows from xp_ledger where user_id = ${NARA}::uuid`
    );
    assert.equal(Number(xpRows.rows[0]?.rows), 1, "hanya satu baris XP untuk event penyelesaian node pertama");
    assert.equal(Number(xpRows.rows[0]?.total) - Number(xpBefore.rows[0]?.total), submitA.xpAwarded);

    const challengeNode = naraDraft.nodes.find((n) => n.kind === "CHALLENGE");
    assert.ok(challengeNode);
    const chSession = await sessions.startSession(NARA, naraContextId, {
      nodeId: challengeNode.id,
      requestId: `z6-challenge-${RUN_ID}`,
    });
    const chDto = await sessions.getSession(chSession, NARA);
    assert.equal(chDto.instantFeedback, false);
    assert.equal(
      await errorStatus(() => sessions.checkAnswer(chSession, NARA, answerFor(chDto.items[0], undefined, true))),
      409
    );
    const chAnswers = buildAnswers(chDto.items, naraDraftItems, true);
    const [chSubmit1, chSubmit2] = await Promise.all([
      sessions.submitSession(chSession, NARA, chAnswers),
      sessions.submitSession(chSession, NARA, chAnswers),
    ]);
    assert.equal(chSubmit1.scoreNum, chDto.items.length);
    assert.deepEqual(chSubmit1, chSubmit2);
    const progressRows = await dbMod.db.execute<{ attempt_count: number }>(
      sql`select attempt_count from node_progress where context_id = ${naraContextId}::uuid and node_id = ${challengeNode.id}::uuid`
    );
    assert.equal(Number(progressRows.rows[0]?.attempt_count), 1, "progres tantangan konkuren terekonsiliasi sekali");

    const dtoB = await (async () => {
      const sid = await sessions.startSession(NARA, naraContextId, {
        nodeId: nodeB.id,
        requestId: `z6-session-b-${RUN_ID}`,
      });
      return sessions.getSession(sid, NARA);
    })();
    assertNoAnswerKey(dtoB.items);
    const matchItem = dtoB.items.find((i) => i.kind === "matching");
    assert.ok(matchItem, "soal menjodohkan muncul di sesi");
    assert.equal("pairs" in matchItem, false);
    const partialMatch: SubmittedAnswerDTO = {
      itemId: matchItem.id,
      pairs: [
        { leftId: "l1", rightId: "r2" },
        { leftId: "l2", rightId: "r1" },
        { leftId: "l3", rightId: "r3" },
      ],
    };
    const partialFb = await sessions.checkAnswer(dtoB.sessionId, NARA, partialMatch);
    assert.equal(partialFb.correct, false);
    assert.ok(Math.abs(partialFb.scoreFraction - 1 / 3) < 1e-6);

    const wrongSessionId = await sessions.startSession(NARA, naraContextId, {
      nodeId: practiceNodes[2]?.id ?? practiceNodes[0].id,
      requestId: `z6-rec-base-${RUN_ID}`,
    });
    const wrongDto = await sessions.getSession(wrongSessionId, NARA);
    const wrongTarget = wrongDto.items[0];
    await sessions.checkAnswer(wrongSessionId, NARA, answerFor(wrongTarget, undefined, false));
    await sessions.submitSession(
      wrongSessionId,
      NARA,
      wrongDto.items.filter((i) => i.id !== wrongTarget.id).map((i) => answerFor(i, naraDraftItems.find((d) => d.id === i.id), true))
    );

    const targetTopicId = wrongTarget.topicId;
    const wrongTopicEvidence = await dbMod.db.execute<{ observed_count: number }>(
      sql`select observed_count from topic_evidence where context_id = ${naraContextId}::uuid and topic_id = ${targetTopicId}::uuid`
    );
    assert.ok(Number(wrongTopicEvidence.rows[0]?.observed_count) >= 1);

    const [m1, m2] = await Promise.all([
      sessions.startRecovery(NARA, naraContextId, targetTopicId),
      sessions.startRecovery(NARA, naraContextId, targetTopicId),
    ]);
    assert.equal(m1.recoveryId, m2.recoveryId, "klik ganda startRecovery memakai misi yang sama");

    const seenRecoveryItems: string[] = [];
    let exhausted = false;
    for (let cycle = 0; cycle < 12; cycle++) {
      const started = cycle === 0 ? m1 : await sessions.startRecovery(NARA, naraContextId, targetTopicId).catch((err: unknown) => {
        assert.equal((err as { status?: number }).status, 404);
        exhausted = true;
        return null;
      });
      if (!started) break;
      const recSessionId = await sessions.startSession(NARA, naraContextId, {
        recoveryId: started.recoveryId,
        requestId: `z6-rec-sesi-${cycle}-${RUN_ID}`,
      });
      const recDto = await sessions.getSession(recSessionId, NARA);
      assert.equal(recDto.kind, "RECOVERY");
      assertNoAnswerKey(recDto.items);
      for (const it of recDto.items) seenRecoveryItems.push(it.id);
      await sessions.submitSession(recSessionId, NARA, buildAnswers(recDto.items, naraDraftItems, true));
    }
    assert.equal(exhausted, true, "cadangan habis harus ditolak 404 dengan fallback aman");
    assert.ok(seenRecoveryItems.length >= 2, "varian soal pemulihan baru benar-benar dipakai");
    assert.equal(new Set(seenRecoveryItems).size, seenRecoveryItems.length, "soal cadangan tidak diulang setelah selesai");
  });

  await t.test("T12: bukti topik 0/1/3 item, ambang skor, dan deduplikasi percobaan ulang", () => {
    const topicId = "topik-bukti";
    const t0 = new Date("2026-01-01T00:00:00.000Z");
    assert.deepEqual(evidence.summarizeTopic(topicId, []), {
      topicId,
      observedCount: 0,
      correctEquivalent: 0,
      status: "not_assessed",
      lastIncorrectAt: null,
    });

    const one = evidence.summarizeTopic(topicId, [{ itemId: "i1", topicId, scoreFraction: 1, submittedAt: t0 }]);
    assert.equal(one.observedCount, 1);
    assert.equal(one.status, "early_evidence", "1 soal benar tidak boleh disebut menguasai");

    const threeCorrect = evidence.summarizeTopic(
      topicId,
      [1, 2, 3].map((n) => ({ itemId: `i${n}`, topicId, scoreFraction: 1, submittedAt: new Date(t0.getTime() + n * 1000) }))
    );
    assert.equal(threeCorrect.observedCount, 3);
    assert.equal(threeCorrect.status, "doing_well");
    assert.equal(threeCorrect.correctEquivalent, 3);

    const twoOfThree = evidence.summarizeTopic(
      topicId,
      [
        { itemId: "i1", topicId, scoreFraction: 1, submittedAt: t0 },
        { itemId: "i2", topicId, scoreFraction: 1, submittedAt: new Date(t0.getTime() + 1000) },
        { itemId: "i3", topicId, scoreFraction: 0, submittedAt: new Date(t0.getTime() + 2000) },
      ]
    );
    assert.equal(twoOfThree.observedCount, 3);
    assert.equal(twoOfThree.status, "developing");
    assert.ok(twoOfThree.lastIncorrectAt !== null);

    const oneOfThree = evidence.summarizeTopic(
      topicId,
      [
        { itemId: "i1", topicId, scoreFraction: 0, submittedAt: t0 },
        { itemId: "i2", topicId, scoreFraction: 0, submittedAt: new Date(t0.getTime() + 1000) },
        { itemId: "i3", topicId, scoreFraction: 1, submittedAt: new Date(t0.getTime() + 2000) },
      ]
    );
    assert.equal(oneOfThree.status, "review_recommended");

    const memorized = evidence.summarizeTopic(topicId, [
      { itemId: "i1", topicId, scoreFraction: 1, submittedAt: new Date(t0.getTime() + 60_000) },
      { itemId: "i1", topicId, scoreFraction: 0, submittedAt: t0 },
    ]);
    assert.equal(memorized.observedCount, 1, "jawaban ulang soal yang sama tidak menambah ukuran sampel");
    assert.equal(memorized.correctEquivalent, 0, "hafalan percobaan kedua tidak mengubah skor pertama");
  });

  await t.test("T14: batas zona waktu hari XP/streak, eventKey duplikat konkuren, dan batas harian", async () => {
    assert.equal(rewards.localDayForInstant(new Date("2026-12-28T16:59:59.000Z"), "Asia/Jakarta"), "2026-12-28");
    assert.equal(rewards.localDayForInstant(new Date("2026-12-28T17:00:00.000Z"), "Asia/Jakarta"), "2026-12-29");
    assert.equal(rewards.localDayForInstant(new Date("2026-12-28T17:00:00.000Z"), "UTC"), "2026-12-28");

    const streak = rewards.computeStreak(["2026-12-29", "2026-12-29", "2026-12-28"], "2026-12-29");
    assert.equal(streak.currentStreakDays, 2, "tanggal duplikat tidak menambah streak");
    assert.equal(streak.longestStreakDays, 2);

    const dupKey = `z6-dup-event-${RUN_ID}`;
    const awards = await Promise.all(
      Array.from({ length: 5 }, () =>
        dbMod.withTransaction((tx) =>
          award.awardXp(tx, { userId: NARA, contextId: naraContextId, eventKey: dupKey, amount: 10, localDay: "2026-01-05" })
        )
      )
    );
    assert.equal(awards.reduce((a, b) => a + b, 0), 10, "lima award konkuren dengan eventKey sama hanya membayar sekali");

    const capDay = "2026-01-06";
    const first = await dbMod.withTransaction((tx) =>
      award.awardXp(tx, { userId: NARA, contextId: naraContextId, eventKey: `${capDay}-a`, amount: 295, localDay: capDay })
    );
    const capped = await dbMod.withTransaction((tx) =>
      award.awardXp(tx, { userId: NARA, contextId: naraContextId, eventKey: `${capDay}-b`, amount: 10, localDay: capDay })
    );
    const over = await dbMod.withTransaction((tx) =>
      award.awardXp(tx, { userId: NARA, contextId: naraContextId, eventKey: `${capDay}-c`, amount: 10, localDay: capDay })
    );
    assert.equal(first, 295);
    assert.equal(capped, rewards.DAILY_XP_CAP - 295);
    assert.equal(over, 0, "melewati batas harian mengembalikan 0 XP tanpa melempar error ke aktivitas belajar");
  });

  await t.test("T15/T16/T17/T19: undangan, rotasi, revisi draft, otorisasi draft & publikasi", async () => {
    const tAdv = await generateAdventure(TEACHER, TEACHER_MATERIAL, "guru-generate");
    teacherAdventureId = tAdv.adventureId;
    teacherVersionId = tAdv.versionId;
    const tAdv2 = await generateAdventure(TEACHER_2, TEACHER_2_MATERIAL, "guru2-generate");
    teacherAdventureId2 = tAdv2.adventureId;
    teacherVersionId2 = tAdv2.versionId;

    const room = await classroom.createClassroom(TEACHER, { name: "Kelas 8 Uji", requestId: `z6-room-${RUN_ID}` });
    classroomId = room.id;
    inviteCode = room.code;

    const ownerDetail = await classroom.getClassroomDetail(TEACHER, classroomId);
    assert.equal(ownerDetail.role, "owner");
    assert.equal(ownerDetail.memberCount, 0);
    assert.equal(ownerDetail.hasActiveInvite, true);
    assert.equal(await errorStatus(() => classroom.getClassroomDetail(OUTSIDER, classroomId)), 404);
    assert.equal(await errorStatus(() => classroom.rotateInvite(NARA, classroomId, `z6-rot-bukan-${RUN_ID}`)), 403);

    const rotated = await classroom.rotateInvite(TEACHER, classroomId, `z6-rotate-${RUN_ID}`);
    assert.notEqual(rotated.code, room.code);
    inviteCode = rotated.code;
    assert.equal(await errorStatus(() => classroom.joinClassroom(NARA, room.code)), 404, "kode lama mati setelah rotasi");

    const joined = await classroom.joinClassroom(NARA, inviteCode);
    assert.equal(joined.alreadyMember, false);
    const joinedAgain = await classroom.joinClassroom(NARA, inviteCode);
    assert.equal(joinedAgain.alreadyMember, true);
    await classroom.joinClassroom(BIMA, inviteCode);
    const memberCountRows = await dbMod.db.execute<{ n: number }>(
      sql`select count(*)::int as n from class_memberships where classroom_id = ${classroomId}::uuid and user_id = ${NARA}::uuid`
    );
    assert.equal(Number(memberCountRows.rows[0]?.n), 1, "keanggotaan siswa unik meski gabung dua kali");

    const studentDetail = await classroom.getClassroomDetail(NARA, classroomId);
    assert.equal(studentDetail.role, "student");
    assert.equal((await classroom.getClassroomDetail(TEACHER, classroomId)).memberCount, 2);

    assert.equal(await errorStatus(() => draft.getDraft(OUTSIDER, teacherAdventureId, teacherVersionId)), 404);
    assert.equal(await errorStatus(() => draft.getDraft(NARA, teacherAdventureId, teacherVersionId)), 404);
    assert.equal(await errorStatus(() => draft.getDraft(BIMA, naraAdventureId, naraVersionId)), 404);

    const d0 = await draft.getDraft(TEACHER, teacherAdventureId, teacherVersionId);
    assert.equal(
      await errorStatus(() =>
        draft.patchDraft(TEACHER, teacherAdventureId, {
          versionId: teacherVersionId,
          expectedRevision: d0.revisionNo + 99,
          title: "Revisi usang",
        })
      ),
      409
    );
    assert.equal(
      await errorStatus(() =>
        draft.patchDraft(NARA, teacherAdventureId, {
          versionId: teacherVersionId,
          expectedRevision: d0.revisionNo,
          title: "Suntingan orang lain",
        })
      ),
      404
    );
    const edited = await draft.patchDraft(TEACHER, teacherAdventureId, {
      versionId: teacherVersionId,
      expectedRevision: d0.revisionNo,
      title: "Siklus Air Kelas (Revisi 2)",
    });
    assert.equal(edited.revisionNo, d0.revisionNo + 1);
    assert.equal(edited.invalidItemCount, 0);
    const afterEdit = await draft.getDraft(TEACHER, teacherAdventureId, teacherVersionId);
    assert.equal(afterEdit.reviewedAt, null);
    assert.equal(afterEdit.reviewedRevision, null);

    assert.equal(
      await errorStatus(() =>
        classroom.publishToClass(TEACHER, classroomId, {
          adventureId: teacherAdventureId,
          versionId: teacherVersionId,
          expectedRevision: d0.revisionNo,
          requestId: `z6-publish-usang-${RUN_ID}`,
        })
      ),
      409,
      "revisi usang ditolak"
    );
    assert.equal(
      await errorStatus(() =>
        classroom.publishToClass(NARA, classroomId, {
          adventureId: teacherAdventureId,
          versionId: teacherVersionId,
          expectedRevision: edited.revisionNo,
          requestId: `z6-publish-murid-${RUN_ID}`,
        })
      ),
      403
    );

    const firstItem = afterEdit.items[0];
    await dbMod.db.execute(sql`update items set verification_status = 'flagged' where id = ${firstItem.id}::uuid`);
    assert.equal(
      await errorStatus(() =>
        classroom.publishToClass(TEACHER, classroomId, {
          adventureId: teacherAdventureId,
          versionId: teacherVersionId,
          expectedRevision: edited.revisionNo,
          requestId: `z6-publish-belumvalid-${RUN_ID}`,
        })
      ),
      422,
      "draft dengan soal belum terverifikasi ditolak 422"
    );
    await dbMod.db.execute(sql`update items set verification_status = 'verified' where id = ${firstItem.id}::uuid`);

    const pub = await classroom.publishToClass(TEACHER, classroomId, {
      adventureId: teacherAdventureId,
      versionId: teacherVersionId,
      expectedRevision: edited.revisionNo,
      requestId: `z6-publish-${RUN_ID}`,
    });
    publicationId = pub.publicationId;
    assert.equal(pub.versionId, teacherVersionId);
    const afterPublish = await draft.getDraft(TEACHER, teacherAdventureId, teacherVersionId);
    assert.equal(afterPublish.state, "PUBLISHED");
    assert.ok(afterPublish.reviewedAt !== null);
    assert.equal(afterPublish.reviewedRevision, edited.revisionNo);

    const republish = await classroom.publishToClass(TEACHER, classroomId, {
      adventureId: teacherAdventureId,
      versionId: teacherVersionId,
      expectedRevision: edited.revisionNo,
      requestId: `z6-publish-ulang-${RUN_ID}`,
    });
    assert.equal(republish.publicationId, publicationId, "publish ulang versi yang sama tidak menduplikasi publikasi aktif");

    assert.equal(
      await errorStatus(() =>
        draft.patchDraft(TEACHER, teacherAdventureId, {
          versionId: teacherVersionId,
          expectedRevision: edited.revisionNo,
          title: "Mengubah setelah terbit",
        })
      ),
      409,
      "draft yang sudah diterbitkan tidak bisa diubah lagi sehingga versi percobaan lama tetap utuh"
    );
  });

  await t.test("T18/T19/T21/T28: progres kelas akurat, IDOR tertolak, lapor soal, moderasi chat, dan riwayat klasik", async () => {
    const { contextId: ctxNara } = await classroom.startPublication(NARA, classroomId, publicationId);
    assert.equal(
      (await classroom.startPublication(NARA, classroomId, publicationId)).contextId,
      ctxNara,
      "mulai penugasan dua kali idempoten"
    );
    assert.equal(await errorStatus(() => classroom.startPublication(TEACHER, classroomId, publicationId)), 409);
    naraClassContextId = ctxNara;

    const beforeAnyProgress = await classroom.getClassProgress(TEACHER, classroomId, publicationId);
    assert.equal(beforeAnyProgress.enrolledCount, 2);
    assert.equal(beforeAnyProgress.startedCount, 1);
    assert.ok(beforeAnyProgress.topicAggregates.every((t) => t.attemptedStudents === 0 && t.observedResponses === 0));

    const tDraft = await draft.getDraft(TEACHER, teacherAdventureId, teacherVersionId);
    const practiceNode = tDraft.nodes.find((n) => n.kind === "PRACTICE");
    assert.ok(practiceNode);
    naraClassSessionId = await sessions.startSession(NARA, naraClassContextId, {
      nodeId: practiceNode.id,
      requestId: `z6-sesi-kelas-nara-${RUN_ID}`,
    });
    const naraDto = await sessions.getSession(naraClassSessionId, NARA);
    naraClassFirstItem = naraDto.items[0];
    assertNoAnswerKey(naraDto.items);
    assert.equal(await errorStatus(() => sessions.startSession(BIMA, naraClassContextId, {
      nodeId: practiceNode.id,
      requestId: `z6-nyusup-konteks-${RUN_ID}`,
    })), 404, "siswa lain tidak bisa masuk konteks milik Nara meski satu kelas");
    await sessions.submitSession(naraClassSessionId, NARA, buildAnswers(naraDto.items, tDraft.items, true));

    const progressAfterNara = await classroom.getClassProgress(TEACHER, classroomId, publicationId);
    assert.equal(progressAfterNara.enrolledCount, 2);
    assert.equal(progressAfterNara.startedCount, 1);
    const bimaRow = progressAfterNara.members.find((m) => m.userId === BIMA);
    assert.ok(bimaRow);
    assert.equal(bimaRow.started, false, "Bima belum mulai tidak boleh ditandai mulai");
    assert.equal(bimaRow.completedNodes, 0);
    const attemptedTopics = new Set(naraDto.items.map((i) => i.topicId)).size;
    const activeAgg = progressAfterNara.topicAggregates.filter((t) => t.attemptedStudents > 0);
    assert.equal(activeAgg.length, attemptedTopics);
    assert.ok(activeAgg.every((t) => t.attemptedStudents === 1), "penyebut topik hanya menghitung siswa yang benar-benar mencoba");
    assert.equal(await errorStatus(() => classroom.getClassProgress(NARA, classroomId, publicationId)), 403);

    const room2 = await classroom.createClassroom(TEACHER_2, { name: "Kelas Guru Lain", requestId: `z6-room2-${RUN_ID}` });
    const pub2 = await classroom.publishToClass(TEACHER_2, room2.id, {
      adventureId: teacherAdventureId2,
      versionId: teacherVersionId2,
      expectedRevision: (await draft.getDraft(TEACHER_2, teacherAdventureId2, teacherVersionId2)).revisionNo,
      requestId: `z6-pub2-${RUN_ID}`,
    });
    assert.equal(await errorStatus(() => classroom.getClassroomDetail(TEACHER, room2.id)), 404);
    assert.equal(await errorStatus(() => classroom.getClassProgress(TEACHER, room2.id, pub2.publicationId)), 404);
    assert.equal(await errorStatus(() => chat.getChat(TEACHER, room2.id)), 404);
    assert.equal(
      await errorStatus(() => classroom.archivePublication(TEACHER, room2.id, pub2.publicationId, `z6-arsip-luar-${RUN_ID}`)),
      404
    );

    await classroom.joinClassroom(TEACHER, room2.code);
    assert.equal((await classroom.getClassroomDetail(TEACHER, room2.id)).role, "student");
    assert.equal(typeof (await chat.getChat(TEACHER, room2.id)).messages.length, "number");
    assert.equal(await errorStatus(() => classroom.getClassProgress(TEACHER, room2.id, pub2.publicationId)), 403);
    assert.equal(await errorStatus(() => classroom.rotateInvite(TEACHER, room2.id, `z6-rot-room2-${RUN_ID}`)), 403);
    assert.equal(
      await errorStatus(() => classroom.archivePublication(TEACHER, room2.id, pub2.publicationId, `z6-arsip-room2-${RUN_ID}`)),
      403
    );
    assert.equal(
      await errorStatus(() => classroom.revokeMember(TEACHER, room2.id, BIMA, `z6-revoke-room2-${RUN_ID}`)),
      403
    );
    assert.equal(await errorStatus(() => chat.dismissReports(TEACHER, room2.id, crypto.randomUUID())), 403);
    assert.equal(await errorStatus(() => chat.setChatEnabled(TEACHER, room2.id, false)), 403);
    assert.equal(await errorStatus(() => chat.setMemberMuted(TEACHER, room2.id, BIMA, true)), 403);
    const publishedRev = (await draft.getDraft(TEACHER, teacherAdventureId, teacherVersionId)).revisionNo;
    assert.equal(
      await errorStatus(() =>
        classroom.publishToClass(TEACHER_2, room2.id, {
          adventureId: teacherAdventureId,
          versionId: teacherVersionId,
          expectedRevision: publishedRev,
          requestId: `z6-curi-draft-guru-${RUN_ID}`,
        })
      ),
      404,
      "guru lain tidak bisa menerbitkan draft milik TEACHER ke kelasnya sendiri"
    );

    assert.equal(await errorStatus(() => issues.reportIssue(OUTSIDER, {
      contextId: naraContextId,
      itemId: naraDto.items[0].id,
      reason: "WRONG_ANSWER",
    })), 404);
    const otherVersionItem = naraDraftItems[0];
    assert.equal(await errorStatus(() => issues.reportIssue(NARA, {
      contextId: naraClassContextId,
      itemId: otherVersionItem.id,
      reason: "TYPO",
    })), 404, "item di luar versi konteks ditolak");

    const reportNote = `Catatan laporan pribadi ${RUN_ID}`;
    const report = await issues.reportIssue(NARA, {
      contextId: naraClassContextId,
      itemId: naraDto.items[0].id,
      reason: "TYPO",
      note: reportNote,
    });
    assert.ok(report.id);
    const reportRows = await dbMod.db.execute<{ reporter_id: string; reason_code: string }>(
      sql`select reporter_id, reason_code from issue_reports where id = ${report.id}::uuid`
    );
    assert.equal(reportRows.rows[0]?.reporter_id, NARA);
    assert.equal(reportRows.rows[0]?.reason_code, "TYPO");
    const sessionJson = JSON.stringify(await sessions.getSession(naraClassSessionId, NARA));
    assert.equal(sessionJson.includes(reportNote), false, "catatan laporan tidak bocor ke DTO sesi");
    const tDraftAfterReport = await draft.getDraft(TEACHER, teacherAdventureId, teacherVersionId);
    assert.equal(tDraftAfterReport.versionId, teacherVersionId);
    assertNoAnswerKey(naraDto.items);

    assert.equal(await errorStatus(() => chat.sendMessage(OUTSIDER, classroomId, { id: crypto.randomUUID(), body: "Halo" })), 404);
    assert.equal(await errorStatus(() => chat.sendMessage(NARA, classroomId, {
      id: crypto.randomUUID(),
      body: "Hubungi saya di 081234567890",
    })), 400);
    assert.equal(await errorStatus(() => chat.sendMessage(NARA, classroomId, {
      id: crypto.randomUUID(),
      body: "https://contoh.id",
    })), 400);

    const msgId = crypto.randomUUID();
    await chat.sendMessage(NARA, classroomId, { id: msgId, body: "Halo kelas, selamat belajar!" });
    assert.equal(
      await errorStatus(() => chat.sendMessage(BIMA, classroomId, { id: msgId, body: "Bajak ID pesan Nara" })),
      409,
      "memakai ulang ID pesan orang lain ditolak"
    );
    const teacherMsg = crypto.randomUUID();
    await chat.sendMessage(TEACHER, classroomId, { id: teacherMsg, body: "Selamat datang di kelas." });
    assert.equal(await errorStatus(() => chat.reportMessage(TEACHER, classroomId, teacherMsg, "spam")), 400);
    await chat.reportMessage(NARA, classroomId, teacherMsg, "spam");

    const teacherView = await chat.getChat(TEACHER, classroomId);
    const ownReportedTeacherMsg = teacherView.messages.find((m) => m.id === teacherMsg);
    assert.equal(ownReportedTeacherMsg?.moderation, null, "jumlah laporan pada pesan guru tidak ditampilkan ke guru");
    assert.equal((await chat.getChat(BIMA, classroomId)).messages.find((m) => m.id === teacherMsg)?.reportedByMe, false);
    assert.equal((await chat.getChat(NARA, classroomId)).messages.find((m) => m.id === teacherMsg)?.reportedByMe, true);

    await chat.reportMessage(BIMA, classroomId, msgId, "unsafe");
    assert.ok(
      ((await chat.getChat(TEACHER, classroomId)).messages.find((m) => m.id === msgId)?.moderation?.openReports ?? 0) >= 1
    );
    assert.equal(await errorStatus(() => chat.dismissReports(NARA, classroomId, msgId)), 403);
    assert.equal(await errorStatus(() => chat.dismissReports(TEACHER, classroomId, teacherMsg)), 404);
    await chat.dismissReports(TEACHER, classroomId, msgId);
    assert.equal(
      (await chat.getChat(TEACHER, classroomId)).messages.find((m) => m.id === msgId)?.moderation?.openReports,
      0
    );

    assert.equal(await errorStatus(() => chat.deleteMessage(BIMA, classroomId, teacherMsg)), 403);
    await chat.deleteMessage(TEACHER, classroomId, msgId);
    assert.equal((await chat.getChat(BIMA, classroomId)).messages.find((m) => m.id === msgId)?.body, null);

    assert.equal(await errorStatus(() => chat.setMemberMuted(NARA, classroomId, BIMA, true)), 403);
    assert.equal(await errorStatus(() => chat.setMemberMuted(TEACHER, classroomId, TEACHER, true)), 404);
    await chat.setMemberMuted(TEACHER, classroomId, NARA, true);
    assert.equal(await errorStatus(() => chat.sendMessage(NARA, classroomId, {
      id: crypto.randomUUID(),
      body: "Pesan setelah dibisukan",
    })), 403);
    await chat.setMemberMuted(TEACHER, classroomId, NARA, false);

    assert.equal(await errorStatus(() => chat.setChatEnabled(NARA, classroomId, false)), 403);
    await chat.setChatEnabled(TEACHER, classroomId, false);
    assert.equal(await errorStatus(() => chat.sendMessage(NARA, classroomId, {
      id: crypto.randomUUID(),
      body: "Pesan saat chat ditutup",
    })), 403);
    assert.equal(await errorStatus(() => chat.sendMessage(TEACHER, classroomId, {
      id: crypto.randomUUID(),
      body: "Guru tetap bisa mengirim saat chat murid ditutup.",
    })), 0);
    await chat.setChatEnabled(TEACHER, classroomId, true);

    await profile.patchLearnerProfile(NARA, { leaderboardVisible: true });
    const boardBefore = await leaderboard.getLeaderboard(BIMA, "class", classroomId);
    assert.ok(
      boardBefore.top.some((r) => r.nickname === "Nara" && !r.isMe && r.xp > 0),
      "Nara benar-benar tampil di papan peringkat sebelum mematikan setelan (uji tidak vakuus)"
    );
    for (const row of boardBefore.top) {
      assert.deepEqual(Object.keys(row).sort(), ["avatar", "grade", "isMe", "nickname", "rank", "xp"]);
    }

    await profile.patchLearnerProfile(NARA, { leaderboardVisible: false });
    const boardAfter = await leaderboard.getLeaderboard(BIMA, "class", classroomId);
    assert.equal(boardAfter.top.some((r) => r.nickname === "Nara"), false);
    const ownBoard = await leaderboard.getLeaderboard(NARA, "class", classroomId);
    assert.equal(ownBoard.visible, false);
    assert.equal(ownBoard.top.some((r) => r.isMe), false);
    assert.equal(await errorStatus(() => leaderboard.getLeaderboard(OUTSIDER, "class", classroomId)), 404);
    await profile.patchLearnerProfile(NARA, { leaderboardVisible: true });

    for (const [examOwner, resultId, score, status] of [
      [NARA, naraClassicResultId, 88, "LULUS"],
      [BIMA, bimaClassicResultId, 45, "TIDAK_LULUS"],
    ] as const) {
      const examId = crypto.randomUUID();
      await client.query(
        "insert into exams (id, user_id, jenjang, kelas, semester, mata_pelajaran, soal_pg, soal_essay) values ($1, $2, 'SMP', 8, 1, 'IPA', $3::json, $4::json)",
        [examId, examOwner, JSON.stringify([]), JSON.stringify([])]
      );
      await client.query(
        "insert into exam_results (id, exam_id, user_id, jawaban_pg, jawaban_essay, nilai_pg, nilai_essay, nilai_total, benar_pg, salah_pg, status) values ($1, $2, $3, $4::json, $5::json, $6, 0, $6, 8, 2, $7)",
        [resultId, examId, examOwner, JSON.stringify({}), JSON.stringify({}), score, status]
      );
    }
    const naraHistory = await history.getExamHistory(NARA);
    assert.equal(naraHistory.total, 1);
    assert.equal(naraHistory.exams.length, 1);
    assert.equal(naraHistory.exams[0].resultId, naraClassicResultId);
    assert.equal(naraHistory.exams[0].score, 88);
    const bimaHistory = await history.getExamHistory(BIMA);
    assert.equal(bimaHistory.exams.length, 1);
    assert.equal(bimaHistory.exams[0].resultId, bimaClassicResultId);
    assert.equal((await history.getExamHistory(TEACHER)).exams.length, 0, "guru tidak melihat riwayat ujian klasik murid");
    assert.equal((await history.getExamHistory(OUTSIDER)).exams.length, 0);

    assert.equal(await errorStatus(() => sessions.getSession(naraPersonalSessionId, TEACHER)), 404);
    assert.equal(await errorStatus(() => sessions.getSession(naraClassSessionId, TEACHER)), 404);
    assert.equal(await errorStatus(() => draft.getDraft(TEACHER, naraAdventureId, naraVersionId)), 404);
  });

  await t.test("T20/T25: pencabutan akses langsung berlaku, arsip publikasi & retensi hapus petualangan", async () => {
    const tDraft = await draft.getDraft(TEACHER, teacherAdventureId, teacherVersionId);
    const bimaStart = await classroom.startPublication(BIMA, classroomId, publicationId);
    bimaClassContextId = bimaStart.contextId;
    const bimaNode = tDraft.nodes.find((n) => n.kind === "PRACTICE");
    assert.ok(bimaNode);
    bimaClassSessionId = await sessions.startSession(BIMA, bimaClassContextId, {
      nodeId: bimaNode.id,
      requestId: `z6-sesi-kelas-bima-${RUN_ID}`,
    });

    assert.equal(await errorStatus(() => classroom.revokeMember(NARA, classroomId, BIMA, `z6-revoke-ilegal-${RUN_ID}`)), 403);
    await classroom.revokeMember(TEACHER, classroomId, NARA, `z6-revoke-${RUN_ID}`);

    assert.equal(await errorStatus(() => chat.getChat(NARA, classroomId)), 404);
    assert.equal(await errorStatus(() => chat.sendMessage(NARA, classroomId, { id: crypto.randomUUID(), body: "Masih di sini" })), 404);
    assert.equal(await errorStatus(() => sessions.getSession(naraClassSessionId, NARA)), 404);
    assert.ok(naraClassFirstItem);
    assert.equal(await errorStatus(() => sessions.checkAnswer(naraClassSessionId, NARA, answerFor(naraClassFirstItem!, undefined, true))), 404);
    assert.equal(await errorStatus(() => sessions.submitSession(naraClassSessionId, NARA, [])), 404);
    assert.equal(
      await errorStatus(() =>
        sessions.startSession(NARA, naraClassContextId, { nodeId: bimaNode.id, requestId: `z6-revoked-start-${RUN_ID}` })
      ),
      404
    );
    assert.equal(await errorStatus(() => classroom.startPublication(NARA, classroomId, publicationId)), 404);
    assert.equal(await errorStatus(() => classroom.getClassroomDetail(NARA, classroomId)), 404);
    assert.equal(await errorStatus(() => leaderboard.getLeaderboard(NARA, "class", classroomId)), 404);
    assert.equal(await errorStatus(() => classroom.joinClassroom(NARA, inviteCode)), 409);

    assert.equal((await sessions.getSession(naraPersonalSessionId, NARA)).state, "finalized", "petualangan pribadi Nara tidak ikut tercabut");
    assert.equal((await chat.getChat(BIMA, classroomId)).messages.length > 0, true, "anggota aktif lain tetap normal");
    const progressAfterRevoke = await classroom.getClassProgress(TEACHER, classroomId, publicationId);
    assert.equal(progressAfterRevoke.members.some((m) => m.userId === NARA), false);

    assert.equal(
      await errorStatus(() => classroom.archivePublication(BIMA, classroomId, publicationId, `z6-arsip-murid-${RUN_ID}`)),
      403
    );
    await classroom.archivePublication(TEACHER, classroomId, publicationId, `z6-arsip-${RUN_ID}`);
    assert.equal(await errorStatus(() => classroom.startPublication(BIMA, classroomId, publicationId)), 404, "tugas arsip tidak bisa dimulai ulang oleh yang belum mulai");
    assert.equal(
      (await sessions.getSession(bimaClassSessionId, BIMA)).state,
      "open",
      "sesi yang sudah dimulai tetap bisa dibuka sesudah publikasi diarsipkan (Q10)"
    );
    const unopenedNode = tDraft.nodes.find((n) => n.id !== bimaNode.id);
    assert.ok(unopenedNode);
    assert.equal(
      await errorStatus(() =>
        sessions.startSession(BIMA, bimaClassContextId, { nodeId: unopenedNode.id, requestId: `z6-arsip-node-baru-${RUN_ID}` })
      ),
      404,
      "memulai sesi baru pada publikasi arsip ditolak"
    );

    assert.equal(await errorStatus(() => draft.deleteAdventure(NARA, teacherAdventureId)), 404);
    const publishedDelete = await draft.deleteAdventure(TEACHER, teacherAdventureId);
    assert.deepEqual(publishedDelete, { outcome: "archived" }, "petualangan yang pernah diterbitkan diarsipkan, bukan dihapus permanen");
    assert.equal(await errorStatus(() => draft.getDraft(TEACHER, teacherAdventureId)), 404);
    assert.equal((await draft.listOwnedAdventures(TEACHER)).some((a) => a.adventureId === teacherAdventureId), false);
    assert.equal((await classroom.getClassProgress(TEACHER, classroomId, publicationId)).publicationId, publicationId);
    assert.ok((await sessions.getSession(bimaClassSessionId, BIMA)).items.length > 0);

    const personalOnly = await generateAdventure(NARA, NARA_MATERIAL, "nara-hapus");
    const personalDelete = await draft.deleteAdventure(NARA, personalOnly.adventureId);
    assert.deepEqual(personalDelete, { outcome: "deleted" });
    assert.equal(await errorStatus(() => draft.getDraft(NARA, personalOnly.adventureId)), 404);
    const leftoverContexts = await dbMod.db.execute<{ n: number }>(
      sql`select count(*)::int as n from learning_contexts where version_id = ${personalOnly.versionId}::uuid`
    );
    assert.equal(Number(leftoverContexts.rows[0]?.n), 0);

    const historyAfter = await history.getExamHistory(NARA);
    assert.equal(historyAfter.exams.length, 1);
    assert.equal(historyAfter.exams[0].score, 88, "data ujian klasik tetap utuh setelah hapus/arsip petualangan");
    assert.equal((await history.getExamHistory(BIMA)).exams[0].score, 45);
    assert.ok((await contexts.listLearningContexts(NARA)).some((c) => c.contextId === naraContextId));
  });

  await t.test("T27: autentikasi konstan, endpoint scheduler 401/200, rate limit 429, dan nol AI bebas", async () => {
    const secret = process.env.JOB_RUNNER_SECRET!;
    assert.equal(jobRunner.verifyJobRunnerSecret(secret, secret), true);
    assert.equal(jobRunner.verifyJobRunnerSecret("salah", secret), false);
    assert.equal(jobRunner.verifyJobRunnerSecret("pendek", "pendek"), false);

    assert.throws(() => jobRunner.requireJobRunnerRequest(new Request("http://localhost/api/internal/jobs/run", { method: "POST" })), (err: unknown) => (err as { status?: number }).status === 401);
    assert.throws(
      () =>
        jobRunner.requireJobRunnerRequest(
          new Request("http://localhost/api/internal/jobs/run", {
            method: "POST",
            headers: { "x-job-runner-secret": "salah-semua" },
          })
        ),
      (err: unknown) => (err as { status?: number }).status === 401
    );
    jobRunner.requireJobRunnerRequest(
      new Request("http://localhost/api/internal/jobs/run", {
        method: "POST",
        headers: { "x-job-runner-secret": secret },
      })
    );
    jobRunner.requireJobRunnerRequest(
      new Request("http://localhost/api/internal/jobs/run", {
        method: "POST",
        headers: { authorization: `Bearer ${secret}` },
      })
    );

    const noAuthRes = await jobRoute.POST(
      new NextRequest("http://localhost/api/internal/jobs/run", { method: "POST" })
    );
    assert.equal(noAuthRes.status, 401);
    const wrongAuthRes = await jobRoute.POST(
      new NextRequest("http://localhost/api/internal/jobs/run", {
        method: "POST",
        headers: { authorization: "Bearer salah" },
      })
    );
    assert.equal(wrongAuthRes.status, 401);

    const queuedLeft = await dbMod.db.execute<{ n: number }>(
      sql`select count(*)::int as n from generation_jobs where state in ('queued', 'running', 'processing')`
    );
    assert.equal(Number(queuedLeft.rows[0]?.n), 0, "tidak ada job tersisa yang bisa memicu panggilan AI");
    const okRes = await jobRoute.POST(
      new NextRequest("http://localhost/api/internal/jobs/run", {
        method: "POST",
        headers: { "x-job-runner-secret": secret },
      })
    );
    assert.equal(okRes.status, 200);

    const rlKey = `z6-runner-rate:${RUN_ID}`;
    const limit = { max: 2, windowSec: 60 };
    assert.equal(await rateLimitMod.rateLimit(rlKey, limit), null);
    assert.equal(await rateLimitMod.rateLimit(rlKey, limit), null);
    const limited = await rateLimitMod.rateLimit(rlKey, limit);
    assert.ok(limited !== null, "permintaan ketiga dalam jendela yang sama kena rate limit");
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get("Retry-After"));
    assert.equal(await rateLimitMod.rateLimit(`${rlKey}:lain`, limit), null, "bucket rate limit terpisah per kunci");

    assert.equal(realGeminiCalls, 0, "nol panggilan Gemini sungguhan selama seluruh tes Z6");
  });
});
