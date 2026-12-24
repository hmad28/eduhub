import test from "node:test";
import assert from "node:assert/strict";
import { cleanItems, itemProblem, sortTopics, type ContentItem, type Outline } from "../lib/adventure/schema.ts";
import { describeCorrectAnswer, gradeAnswer, toPublicItem, type StoredItem } from "../lib/assessment/grading.ts";
import { createInviteCode, digestInviteCode } from "../lib/classroom/invite-code.ts";
import { rankRecoveryCandidates, summarizeTopic, type ItemAttempt } from "../lib/progression/evidence.ts";
import { nicknameOf, sliceBoard, weekStartOf } from "../lib/progression/leaderboard-rules.ts";

const ID = "0d9a8f1e-5a41-4f0a-9a53-1f0a4e6b7c11";
const opts = (...texts: string[]) => texts.map((text, i) => ({ id: "abcde"[i], text }));

const mcq: StoredItem = {
  id: ID,
  topicId: ID,
  kind: "mcq",
  publicPayload: { prompt: "Mana yang abiotik?", options: opts("Jamur", "Air", "Kucing") },
  answerPayload: { correctOptionId: "b" },
};
const matching: StoredItem = {
  id: ID,
  topicId: ID,
  kind: "matching",
  publicPayload: { prompt: "Pasangkan", left: opts("Rumput", "Kelinci", "Jamur"), right: opts("Produsen", "Konsumen", "Pengurai") },
  answerPayload: { pairs: ["a", "b", "c"].map((id) => ({ leftId: id, rightId: id })) },
};

test("proyeksi murid tidak memuat kunci, dan urutan kanan pasangan digeser", () => {
  for (const item of [mcq, matching]) {
    assert.doesNotMatch(JSON.stringify(toPublicItem(item)), /correct|pairs|explanation/);
  }
  const shown = toPublicItem(matching);
  assert.ok(shown.kind === "matching");
  assert.notEqual(shown.right[0].id, "a");
  assert.equal(shown.right.length, 3);
});

test("penilaian pilihan ganda dan nilai sebagian untuk pasangan", () => {
  assert.equal(gradeAnswer(mcq, { itemId: ID, optionId: "b" }).scoreFraction, 1);
  assert.equal(gradeAnswer(mcq, { itemId: ID, optionId: "a" }).scoreFraction, 0);
  assert.equal(describeCorrectAnswer(mcq), "Air");
  const swapped = [["a", "b"], ["b", "a"], ["c", "c"]].map(([leftId, rightId]) => ({ leftId, rightId }));
  assert.ok(Math.abs(gradeAnswer(matching, { itemId: ID, pairs: swapped }).scoreFraction - 1 / 3) < 1e-9);
});

test("jawaban yang bentuknya tidak cocok ditolak", () => {
  assert.throws(() => gradeAnswer(mcq, { itemId: ID, optionId: "z" }));
  assert.throws(() => gradeAnswer(mcq, { itemId: ID, value: true }));
  assert.throws(() => gradeAnswer(matching, { itemId: ID, pairs: [{ leftId: "a", rightId: "a" }] }));
});

const attempt = (itemId: string, scoreFraction: number, minute: number): ItemAttempt => ({
  itemId,
  topicId: "t",
  scoreFraction,
  submittedAt: new Date(Date.UTC(2026, 0, 1, 0, minute)),
});

test("bukti topik memakai percobaan pertama, jadi mengulang soal tidak menaikkan nilai", () => {
  const once = summarizeTopic("t", [attempt("1", 0, 1), attempt("2", 0, 2), attempt("3", 1, 3)]);
  const repeated = summarizeTopic("t", [attempt("1", 0, 1), attempt("2", 0, 2), attempt("3", 1, 3), attempt("1", 1, 9), attempt("2", 1, 10)]);
  assert.deepEqual(repeated, once);
  assert.equal(once.status, "review_recommended");
  assert.equal(summarizeTopic("t", []).status, "not_assessed");
  assert.equal(summarizeTopic("t", [attempt("1", 1, 1)]).status, "early_evidence");
});

test("misi pemulihan mendahulukan topik terlemah dan berhenti menawarkan sesudah diambil", () => {
  const weak = { ...summarizeTopic("t", [attempt("1", 0, 1), attempt("2", 0, 2), attempt("3", 0, 3)]), topicId: "lemah" };
  const slip = { ...summarizeTopic("t", [attempt("1", 1, 1), attempt("2", 0, 2)]), topicId: "meleset" };
  assert.deepEqual(rankRecoveryCandidates([slip, weak]).map((c) => c.topicId), ["lemah", "meleset"]);
  assert.deepEqual(
    rankRecoveryCandidates([slip, weak], new Map([["meleset", new Date(Date.UTC(2026, 0, 2))]])).map((c) => c.topicId),
    ["lemah"]
  );
});

const base = { explanation: "Karena air tidak hidup.", sourceRefs: [] };
const goodItem: ContentItem = { kind: "mcq", prompt: "Mana yang abiotik?", options: opts("Jamur", "Air", "Kucing"), correctOptionId: "b", ...base };

test("soal AI yang rusak atau kembar dibuang", () => {
  assert.equal(itemProblem(goodItem), null);
  assert.ok(itemProblem({ ...goodItem, correctOptionId: "z" }));
  assert.ok(itemProblem({ ...goodItem, options: opts("Air", "air", "Kucing") }));
  const twin = { ...goodItem, prompt: "  mana yang ABIOTIK??" };
  assert.equal(cleanItems([goodItem, twin, { kind: "essay" }, null], new Set()).length, 1);
});

const topic = (key: string, prerequisites: string[]) => ({ key, title: `Topik ${key}`, objective: "Memahami topik ini", prerequisites, sourceRefs: [] });

test("urutan topik mengikuti prasyarat dan menolak putaran", () => {
  const outline = (topics: Outline["topics"]): Outline => ({ title: "Ekosistem", topics });
  assert.deepEqual(sortTopics(outline([topic("c", ["b"]), topic("b", ["a"]), topic("a", [])])).map((t) => t.key), ["a", "b", "c"]);
  assert.throws(() => sortTopics(outline([topic("a", ["b"]), topic("b", ["a"]), topic("c", [])])));
  assert.throws(() => sortTopics(outline([topic("a", ["tidak-ada"]), topic("b", []), topic("c", [])])));
});

test("kode kelas tidak memuat huruf yang mirip dan digest-nya tidak peka huruf kecil", () => {
  const secret = "rahasia-untuk-tes-saja";
  for (let i = 0; i < 50; i++) assert.match(createInviteCode(), /^[A-HJKMNP-Z2-9]{8}$/);
  assert.equal(digestInviteCode(" abcd2345 ", secret), digestInviteCode("ABCD2345", secret));
  assert.throws(() => digestInviteCode("ABCD2345", "pendek"));
});

test("papan peringkat hanya memuat nama panggilan dan mulai hari Senin", () => {
  assert.equal(nicknameOf("Alya Putri Rahma"), "Alya");
  assert.equal(nicknameOf("alya@contoh.id"), "Penjelajah");
  assert.equal(weekStartOf("2026-12-23"), "2026-12-21");
  assert.equal(weekStartOf("2026-12-27"), "2026-12-21");
});

test("murid di luar sepuluh besar melihat baris di sekitarnya", () => {
  const rows = Array.from({ length: 30 }, (_, i) => ({ rank: i + 1, nickname: `M${i}`, avatar: 0, grade: null, xp: 300 - i * 5, isMe: i === 20 }));
  const board = sliceBoard(rows);
  assert.equal(board.top.length, 10);
  assert.deepEqual(board.around.map((r) => r.rank), [20, 21, 22]);
  assert.equal(board.xpToNext, 5);
  assert.deepEqual(sliceBoard(rows.slice(0, 10)).around, []);
});
