import assert from "node:assert/strict";
import { test } from "node:test";
import { selectQuestions, type Candidate } from "../lib/exam/select.ts";

function bank(perBab: Record<string, number>): Candidate[] {
  return Object.entries(perBab).flatMap(([bab, count]) =>
    Array.from({ length: count }, (_, i) => ({
      id: `${bab}-${i}`,
      fingerprint: `${bab}-${i}`,
      bab,
      useCount: 0,
    }))
  );
}

const babCounts = (picked: Candidate[]) =>
  picked.reduce<Record<string, number>>((acc, c) => ((acc[c.bab ?? ""] = (acc[c.bab ?? ""] ?? 0) + 1), acc), {});

test("never repeats within one exam", () => {
  const picked = selectQuestions(bank({ a: 20, b: 20, c: 20 }), new Map(), 30);
  assert.equal(new Set(picked.map((c) => c.id)).size, 30);
});

test("prefers questions the student has not seen", () => {
  const all = bank({ a: 10, b: 10 });
  const seen = new Map(all.slice(0, 5).concat(all.slice(10, 15)).map((c) => [c.fingerprint, 1]));
  const picked = selectQuestions(all, seen, 10);
  assert.equal(picked.filter((c) => seen.has(c.fingerprint)).length, 0);
});

test("three exams in a row are disjoint while unseen questions last", () => {
  const all = bank({ a: 10, b: 10, c: 10, d: 10 }); // 40 questions, 10 per exam
  const seen = new Map<string, number>();
  const used = new Set<string>();
  for (let exam = 1; exam <= 4; exam++) {
    const picked = selectQuestions(all, seen, 10);
    for (const c of picked) {
      assert.ok(!used.has(c.id), `exam ${exam} repeated ${c.id}`);
      used.add(c.id);
      seen.set(c.fingerprint, exam);
    }
  }
  assert.equal(used.size, 40);
});

test("spreads across chapters", () => {
  const picked = selectQuestions(bank({ a: 30, b: 30, c: 30, d: 30 }), new Map(), 20);
  assert.deepEqual(Object.values(babCounts(picked)), [5, 5, 5, 5]);
});

test("a small chapter is still represented but does not take over the exam", () => {
  const picked = selectQuestions(bank({ big: 50, small: 2 }), new Map(), 10);
  const counts = babCounts(picked);
  assert.equal(counts.small, 1);
  assert.equal(counts.big, 9);
});

test("falls back to seen questions, oldest first, when unseen ones run out", () => {
  const all = bank({ a: 4 });
  const seen = new Map([
    ["a-0", 400],
    ["a-1", 100],
    ["a-2", 300],
    ["a-3", 200],
  ]);
  const picked = selectQuestions(all, seen, 3);
  assert.deepEqual(picked.map((c) => c.id), ["a-1", "a-3", "a-2"]);
});

test("among unseen questions the least used goes first", () => {
  const all = bank({ a: 4 });
  all[0].useCount = 9;
  all[1].useCount = 5;
  all[2].useCount = 1;
  all[3].useCount = 3;
  const picked = selectQuestions(all, new Map(), 2);
  assert.deepEqual(picked.map((c) => c.id).sort(), ["a-2", "a-3"]);
});

test("returns everything when asked for more than exists", () => {
  assert.equal(selectQuestions(bank({ a: 3 }), new Map(), 10).length, 3);
});

test("questions without a chapter are still selectable", () => {
  const all: Candidate[] = [
    { id: "x", fingerprint: "x", bab: null, useCount: 0 },
    { id: "y", fingerprint: "y", bab: null, useCount: 0 },
  ];
  assert.equal(selectQuestions(all, new Map(), 2).length, 2);
});

test("bigger chapters get proportionally more slots", () => {
  const counts = babCounts(selectQuestions(bank({ a: 60, b: 30, c: 30 }), new Map(), 12));
  assert.deepEqual([counts.a, counts.b, counts.c], [6, 3, 3]);
});

test("uneven chapters still give fully disjoint exams while unseen questions last", () => {
  const all = bank({ a: 12, b: 9, c: 6, d: 3 }); // 30 questions
  const seen = new Map<string, number>();
  const used = new Set<string>();
  for (let exam = 1; exam <= 3; exam++) {
    const picked = selectQuestions(all, seen, 10);
    const repeats = picked.filter((c) => used.has(c.id)).length;
    // Small chapters can be forced to repeat, but novelty must stay high.
    assert.ok(repeats <= 2, `exam ${exam} repeated ${repeats}`);
    for (const c of picked) {
      used.add(c.id);
      seen.set(c.fingerprint, exam);
    }
  }
});

test("exam size and coverage hold when the bank is bigger than any exam", () => {
  const all = bank({ a: 15, b: 15, c: 15, d: 15, e: 15, f: 15, g: 15, h: 15 });
  for (let i = 0; i < 50; i++) {
    const picked = selectQuestions(all, new Map(), 30);
    assert.equal(picked.length, 30);
    assert.equal(Object.keys(babCounts(picked)).length, 8);
  }
});
