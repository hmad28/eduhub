import assert from "node:assert/strict";
import test from "node:test";
import { cleanMessage, mergeLatest, sharesContact } from "../lib/classroom/chat-rules.ts";
import { findWeakConcepts } from "../lib/exam/weak-concepts.ts";
import type { ClassChatDTO, ClassMessageDTO } from "../types/eduhub.ts";

test("pesan dirapikan tanpa merusak baris baru", () => {
  assert.equal(cleanMessage("  halo\r\n\n\n\nteman\u202E \u200B "), "halo\n\nteman");
  assert.equal(cleanMessage(" \u200B\n "), "");
});

test("kontak dan link ditolak, kalimat pelajaran tidak", () => {
  for (const text of ["wa 0812-3456-7890", "+62 812 3456 7890", "081234567890", "a@b.co", "cek https://x.y", "www.situs.id", "buka tiktok.com ya", "ig.me/abc"]) {
    assert.equal(sharesContact(text), true, text);
  }
  for (const text of ["jawabannya 0,8 atau 80 persen", "1.234.567 + 8.000.000", "Halaman 12 no.3", "aku selesai.Kamu gimana?", "08.00 kita mulai", "suhu 0 8 12 16 20"]) {
    assert.equal(sharesContact(text), false, text);
  }
});

const message = (id: string) => ({ id }) as ClassMessageDTO;
const page = (ids: string[], hasOlder = false) => ({ messages: ids.map(message), hasOlder }) as ClassChatDTO;
const ids = (chat: ClassChatDTO) => chat.messages.map((item) => item.id).join("");

test("pesan terbaru digabung dengan pesan lama yang sudah dimuat", () => {
  const merged = mergeLatest(page(["a", "b", "c", "d"], false), page(["c", "d", "e"], true));
  assert.equal(ids(merged), "abcde");
  assert.equal(merged.hasOlder, false);
  assert.equal(ids(mergeLatest(page(["a", "b"]), page(["x", "y"], true))), "xy", "ada celah, mulai dari halaman terbaru");
  assert.equal(ids(mergeLatest(null, page([]))), "");
});

test("konsep lemah hanya dari soal salah, tanpa isian cadangan", () => {
  const result = (benar: boolean[], konsep: string[]) => ({
    subject: "IPA",
    grading: { pilihanGanda: benar.map((value, index) => ({ nomor: index + 1, benar: value })) },
    review: { pilihanGanda: konsep.map((konsepTerkait, index) => ({ nomor: index + 1, konsepTerkait })) },
  });
  const weak = findWeakConcepts([
    result([false, true, false], ["Rantai makanan", "Fotosintesis", "Konsep dasar"]),
    result([false, false], ["rantai makanan", "Gaya"]),
    { subject: "IPA", grading: null, review: "rusak" },
  ]);
  assert.deepEqual(weak, [
    { subject: "IPA", concept: "Rantai makanan", wrongCount: 2 },
    { subject: "IPA", concept: "Gaya", wrongCount: 1 },
  ]);
});
