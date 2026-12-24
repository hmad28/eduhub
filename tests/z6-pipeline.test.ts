import assert from "node:assert/strict";
import test from "node:test";
import { register } from "node:module";
import type { AdventureBrief, SourceSegment } from "../lib/ai/adventure-prompts.ts";
import type { AiGenerator } from "../lib/ai/provider.ts";
import type { ContentItem } from "../lib/adventure/schema.ts";
import type { StoredItem } from "../lib/assessment/grading.ts";

register("./helpers/register.mjs", import.meta.url);
const { buildOutline, buildTopicContent, ContentError, verifyContent } = await import("../lib/ai/adventure-pipeline.ts");
const { fakeGenerator } = await import("../lib/ai/fake.ts");
const { canonicalHash, cleanItems, itemProblem, keepKnownRefs, outlineSchema, toPayloads } = await import("../lib/adventure/schema.ts");
const { generateRequestSchema } = await import("../lib/adventure/generation.ts");
const { gradeAnswer, describeCorrectAnswer, submittedAnswerSchema, toPublicItem } = await import("../lib/assessment/grading.ts");
const { getGenerationQuotas, getJobRunnerConfig, isGenerationEnabled, isTeacherModeEnabled } = await import("../lib/feature-flags.ts");
const { AuthzError } = await import("../lib/authz/errors.ts");
const { requireJobRunnerRequest, verifyJobRunnerSecret } = await import("../lib/authz/job-runner.ts");
const { LIMITS } = await import("../lib/rate-limit.ts");
const { buildXpEventKey, buildRewardsSummary, computeStreak, isValidIanaTimezone, localDayForInstant, normalizeTimezone, xpAwardForEvent } = await import("../lib/progression/rewards.ts");
const { profilePatchSchema } = await import("../lib/progression/profile.ts");
const { nicknameOf, sliceBoard, weekStartOf } = await import("../lib/progression/leaderboard-rules.ts");

const brief: AdventureBrief = {
  educationLevel: "SMP",
  grade: 8,
  language: "id",
  difficulty: "beginner",
  topicCount: 3,
  sourceKind: "material",
  sourceTitle: "Materi uji",
};
const segments: SourceSegment[] = [{ id: "S1", text: "Teks sumber yang cukup panjang untuk dijadikan bahan pelajaran otomatis di kelas uji." }];
const USER = "10000000-0000-4000-8000-000000000002";
const CONTEXT = "30000000-0000-4000-8000-000000000001";

test("T05/T06/T08: AI tiruan menghasilkan kerangka sah, deterministik, dan menolak graf topik siklik", async () => {
  const first = await buildOutline(fakeGenerator, brief, segments);
  const second = await buildOutline(fakeGenerator, brief, segments);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.equal(first.topics.length, 3);
  assert.equal(outlineSchema.safeParse(first).success, true);

  const cyclic = {
    title: "Siklik",
    topics: [
      { key: "a", title: "A", objective: "A", prerequisites: ["b"], sourceRefs: ["S1"] },
      { key: "b", title: "B", objective: "B", prerequisites: ["a"], sourceRefs: ["S1"] },
    ],
  };
  const badGenerator: AiGenerator = async () => cyclic;
  await assert.rejects(() => buildOutline(badGenerator, brief, segments), (err: unknown) =>
    err instanceof ContentError && err.code === "INVALID_OUTPUT"
  );
});

test("T05: sumber terlalu tipis ditolak sebelum konten diproduksi", async () => {
  const emptyGenerator: AiGenerator = async () => ({ title: "Kosong", topics: [] });
  await assert.rejects(() => buildOutline(emptyGenerator, brief, segments), (err: unknown) =>
    err instanceof ContentError && err.code === "SOURCE_TOO_THIN"
  );
});

test("T07/T09/T11/T12: konten topik dibersihkan, referensi asing dibuang, dan verifikasi buta menggugurkan soal tak sah", async () => {
  const outline = await buildOutline(fakeGenerator, brief, segments);
  const seen = new Set<string>();
  const content = await buildTopicContent(fakeGenerator, brief, outline, "topik-1", segments, seen);
  assert.equal(content.lesson.length, 2);
  assert.ok(content.practice.length > 0);
  assert.equal(itemProblem(content.practice[0]), null);

  const duplicate = cleanItems(
    [
      { ...content.practice[0], sourceRefs: keepKnownRefs(["S1", "S999"], new Set(["S1"])) },
      { ...content.practice[0], sourceRefs: keepKnownRefs(["S1"], new Set(["S1"])) },
    ],
    new Set()
  );
  assert.equal(duplicate.length, 1);
  assert.deepEqual(duplicate[0].sourceRefs, ["S1"]);

  const mcqItem = content.practice.find((item) => item.kind === "mcq") as ContentItem;
  const payloads = toPayloads(mcqItem);
  assert.equal("correctOptionId" in (payloads.publicPayload as Record<string, unknown>), false);
  assert.equal("correctOptionId" in (payloads.answerPayload as Record<string, unknown>), true);
  assert.ok(canonicalHash(mcqItem).length > 0);

  const secondContent = await buildTopicContent(fakeGenerator, brief, outline, "topik-2", segments, new Set());
  const verified = await verifyContent(fakeGenerator, brief, [content, secondContent], segments);
  assert.equal(verified.length, 2);
  assert.equal(verified.reduce((sum, item) => sum + item.challenge.length, 0), 4);

  const badVerify: AiGenerator = async () => [];
  await assert.rejects(() => verifyContent(badVerify, brief, [content, secondContent], segments), (err: unknown) =>
    err instanceof ContentError && err.code === "INVALID_OUTPUT"
  );
});

test("T03/T10/T14: jawaban divalidasi ketat, kunci tidak bocor ke publik, penilaian dan pembahasan akurat", () => {
  const mcq: StoredItem = {
    id: "50000000-0000-4000-8000-000000000001",
    topicId: "topik-1",
    kind: "mcq",
    publicPayload: { prompt: "Pilih satu", options: [{ id: "a", text: "Benar" }, { id: "b", text: "Salah" }] },
    answerPayload: { correctOptionId: "a" },
  };
  const tf: StoredItem = {
    id: "50000000-0000-4000-8000-000000000002",
    topicId: "topik-1",
    kind: "true_false",
    publicPayload: { prompt: "Pernyataan benar" },
    answerPayload: { correct: true },
  };
  const match: StoredItem = {
    id: "50000000-0000-4000-8000-000000000003",
    topicId: "topik-1",
    kind: "matching",
    publicPayload: {
      prompt: "Pasangkan",
      left: [{ id: "l1", text: "Kiri 1" }, { id: "l2", text: "Kiri 2" }],
      right: [{ id: "r1", text: "Kanan 1" }, { id: "r2", text: "Kanan 2" }],
    },
    answerPayload: { pairs: [{ leftId: "l1", rightId: "r1" }, { leftId: "l2", rightId: "r2" }] },
  };

  for (const item of [mcq, tf, match]) {
    const pub = toPublicItem(item);
    assert.equal("correctOptionId" in pub, false);
    assert.equal("correct" in pub, false);
    assert.equal("pairs" in pub, false);
  }

  assert.equal(gradeAnswer(mcq, { itemId: mcq.id, optionId: "a" }).scoreFraction, 1);
  assert.equal(gradeAnswer(mcq, { itemId: mcq.id, optionId: "b" }).scoreFraction, 0);
  assert.throws(() => gradeAnswer(mcq, { itemId: mcq.id, value: true }), /Bentuk jawaban/);
  assert.equal(gradeAnswer(tf, { itemId: tf.id, value: true }).scoreFraction, 1);
  assert.equal(
    gradeAnswer(match, {
      itemId: match.id,
      pairs: [{ leftId: "l1", rightId: "r1" }, { leftId: "l2", rightId: "r2" }],
    }).scoreFraction,
    1
  );
  assert.equal(
    gradeAnswer(match, {
      itemId: match.id,
      pairs: [{ leftId: "l1", rightId: "r2" }, { leftId: "l2", rightId: "r1" }],
    }).scoreFraction,
    0
  );
  assert.equal(
    gradeAnswer(match, {
      itemId: match.id,
      pairs: [{ leftId: "l1", rightId: "r1" }, { leftId: "l2", rightId: "r2" }],
    }).scoreFraction,
    1
  );
  assert.equal(describeCorrectAnswer(mcq), "Benar");
  assert.equal(describeCorrectAnswer(tf), "Benar");
  assert.equal(describeCorrectAnswer(match), "Kiri 1: Kanan 1; Kiri 2: Kanan 2");

  assert.equal(submittedAnswerSchema.safeParse({ itemId: mcq.id, optionId: "a", value: true }).success, false);
  assert.equal(submittedAnswerSchema.safeParse({ itemId: mcq.id, pairs: [], extra: 1 }).success, false);
  assert.equal(generateRequestSchema.safeParse({ requestId: "not-uuid", materials: [] }).success, false);
});

test("T13/T22: XP hanya sekali per event, batas harian dihormati, dan riwayat setelan tidak menerima kolom berbahaya", () => {
  const eventKey = buildXpEventKey({ userId: USER, contextId: CONTEXT, rewardType: "practice" });
  assert.equal(eventKey, buildXpEventKey({ userId: USER, contextId: CONTEXT, rewardType: "practice" }));
  const first = xpAwardForEvent({ eventKey, amount: 10, existingEventKeys: [], awardedToday: 0 });
  assert.equal(first.awarded, 10);
  const repeat = xpAwardForEvent({ eventKey, amount: 10, existingEventKeys: [eventKey], awardedToday: 10 });
  assert.deepEqual([repeat.awarded, repeat.deduped], [0, true]);
  const capped = xpAwardForEvent({ eventKey: "other", amount: 25, existingEventKeys: [], awardedToday: 295 });
  assert.deepEqual([capped.awarded, capped.capped], [5, true]);

  assert.equal(profilePatchSchema.safeParse({ leaderboardVisible: false }).success, true);
  assert.equal(profilePatchSchema.safeParse({ educationLevel: "SMP", grade: 8 }).success, true);
  assert.equal(profilePatchSchema.safeParse({ educationLevel: "SD", grade: 9 }).success, false);
  assert.equal(profilePatchSchema.safeParse({ leaderboardVisible: false, xp: 9999 }).success, false);
  assert.equal(profilePatchSchema.safeParse({ role: "superadmin" }).success, false);
});

test("peringkat: nama panggilan dan potongan papan tidak membocorkan identitas lengkap", () => {
  const rows = Array.from({ length: 15 }, (_, i) => ({
    userId: `u${i}`,
    nickname: nicknameOf(`NamaLengkap${i} Belakang`),
    xp: 300 - i * 10,
    grade: 8,
    rank: i + 1,
    isMe: i === 12,
    avatar: i,
  }));
  const sliced = sliceBoard(rows);
  assert.equal(sliced.top.length, 10);
  assert.equal(sliced.me?.rank, 13);
  assert.equal(sliced.around.length, 3);
  assert.equal(sliced.xpToNext, 10);
  assert.equal(nicknameOf("nara.ramadhan@sekolah.id"), "Penjelajah");
  assert.equal(weekStartOf("2026-12-24"), "2026-12-21");
});

test("rewards: zona waktu, streak, dan batas kuota deterministik", () => {
  const instant = new Date("2026-12-24T18:30:00.000Z");
  assert.equal(localDayForInstant(instant, "Asia/Jakarta"), "2026-12-25");
  assert.equal(localDayForInstant(instant, "UTC"), "2026-12-24");
  assert.equal(isValidIanaTimezone("Asia/Jakarta"), true);
  assert.equal(isValidIanaTimezone("Bumi/Flatitude"), false);
  assert.equal(normalizeTimezone("Bumi/Flatitude"), "Asia/Jakarta");
  assert.deepEqual(computeStreak(["2026-12-24", "2026-12-23", "2026-12-21"], "2026-12-24"), {
    currentStreakDays: 2,
    longestStreakDays: 2,
    activeToday: true,
  });
  const summary = buildRewardsSummary({
    totalXp: 120,
    learningDayStringsDesc: ["2026-12-24"],
    recentEntries: [],
    timezone: "Asia/Jakarta",
    now: instant,
  });
  assert.equal(summary.timezone, "Asia/Jakarta");
  assert.equal(summary.activeToday, false);
  assert.equal(getGenerationQuotas({}).maxPerUserDay, 5);
  assert.equal(getJobRunnerConfig({}).maxAttempts, 3);
  assert.equal(isGenerationEnabled({}), true);
  assert.equal(isTeacherModeEnabled({ EDUHUB_TEACHER_MODE_ENABLED: "false" }), false);
  assert.ok(LIMITS.activityCheck.user.max > 0);
  assert.ok(LIMITS.chatSend.user.max > 0);
  assert.ok(LIMITS.adventureGenerate.user.max > 0);
});

test("T27: runner job gagal tertutup tanpa rahasia atau dengan rahasia pendek", () => {
  const secret = "secret-uji-runner-yang-panjang-123";
  assert.equal(verifyJobRunnerSecret(secret, secret), true);
  assert.equal(verifyJobRunnerSecret("salah", secret), false);
  assert.equal(verifyJobRunnerSecret(null, secret), false);
  assert.equal(verifyJobRunnerSecret(secret, undefined), false);
  assert.equal(verifyJobRunnerSecret(secret, "pendek"), false);
  const request = new Request("http://localhost/api/internal/jobs/run", {
    method: "POST",
    headers: { "x-job-runner-secret": "salah" },
  });
  assert.throws(() => requireJobRunnerRequest(request, secret), (err: unknown) =>
    err instanceof AuthzError && err.status === 401
  );
  const authorized = new Request("http://localhost/api/internal/jobs/run", {
    method: "POST",
    headers: { authorization: `Bearer ${secret}` },
  });
  assert.doesNotThrow(() => requireJobRunnerRequest(authorized, secret));
});
