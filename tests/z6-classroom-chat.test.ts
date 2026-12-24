import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import type { ClassChatDTO } from "../types/eduhub.ts";

register("./helpers/register.mjs", import.meta.url);
const { cleanMessage, mergeLatest, MESSAGE_MAX, sharesContact } = await import("../lib/classroom/chat-rules.ts");
const { reportMessage, dismissReports, sendMessage, setChatEnabled, setMemberMuted } = await import("../lib/classroom/chat.ts");
const { reportIssue } = await import("../lib/adventure/issues.ts");

function sourceOf(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

test("chat kelas: pembersihan karakter kendali, batas panjang, dan penyatuan halaman", () => {
  assert.equal(MESSAGE_MAX, 500);
  assert.equal(cleanMessage("  halo\u200B\u202E\ndunia\r\n\r\n\r\n\r\nakhir  "), "halo\ndunia\n\nakhir");
  assert.equal(cleanMessage("\u0000\u0007\uFEFF"), "");

  for (const text of [
    "081234567890",
    "+62 812-3456-7890",
    "nara@sekolah.id",
    "https://contoh.id/halo",
    "www.contoh.com",
    "bit.ly/xyz",
  ]) {
    assert.equal(sharesContact(text), true, `harus menolak: ${text}`);
  }
  for (const text of [
    "Halo teman-teman, besok kita belajar bersama ya!",
    "2 + 2 = 4 dan pecahan 1/2",
    "Jangan lupa baca halaman 12.",
  ]) {
    assert.equal(sharesContact(text), false, `harus mengizinkan: ${text}`);
  }

  const base: ClassChatDTO = {
    classroomId: "c1",
    className: "Kelas 8A",
    isTeacher: false,
    enabled: true,
    muted: false,
    hasOlder: true,
    messages: [
      { id: "m1", senderName: "Nara", avatar: 1, isMe: false, fromTeacher: false, body: "satu", createdAt: "2026-12-24T00:00:00Z", reportedByMe: false, moderation: null },
      { id: "m2", senderName: "Bima", avatar: 2, isMe: false, fromTeacher: false, body: "dua", createdAt: "2026-12-24T00:01:00Z", reportedByMe: false, moderation: null },
      { id: "m3", senderName: "Nara", avatar: 1, isMe: true, fromTeacher: false, body: "tiga", createdAt: "2026-12-24T00:02:00Z", reportedByMe: false, moderation: null },
    ],
  };
  const latest: ClassChatDTO = {
    ...base,
    hasOlder: false,
    messages: [
      { ...base.messages[2] },
      { id: "m4", senderName: "Guru", avatar: 3, isMe: false, fromTeacher: true, body: "empat", createdAt: "2026-12-24T00:03:00Z", reportedByMe: false, moderation: null },
    ],
  };
  const merged = mergeLatest(base, latest);
  assert.deepEqual(merged.messages.map((m) => m.id), ["m1", "m2", "m3", "m4"]);
  assert.equal(merged.hasOlder, true);
  assert.deepEqual(mergeLatest(null, latest).messages.map((m) => m.id), ["m3", "m4"]);
});

test("chat kelas: moderator, bisukan, tutup chat, kontak murid, dan laporan soal guru terpisah", () => {
  const chat = sourceOf("lib/classroom/chat.ts");
  for (const marker of [
    "await requireClassroomMember(classroomId, userId)",
    "await requireClassroomOwner(classroomId, userId)",
    'if (membership.role !== "owner")',
    "if (!room.enabled)",
    "if (room.mutedAt)",
    "if (sharesContact(body))",
    "if (message.senderId === userId || message.deletedAt)",
    'if (message.senderId === userId) throw missing()',
    "await resolveReports(message.id)",
    "await audit(userId",
    'eq(classMemberships.role, "student")',
  ]) {
    assert.ok(chat.includes(marker), `lib/classroom/chat.ts kehilangan: ${marker}`);
  }
  assert.equal(typeof sendMessage, "function");
  assert.equal(typeof reportMessage, "function");
  assert.equal(typeof dismissReports, "function");
  assert.equal(typeof setChatEnabled, "function");
  assert.equal(typeof setMemberMuted, "function");
});

test("peringkat/setelan dan riwayat ujian: isolasi akun dan keikutsertaan tersaring di SQL", () => {
  const board = sourceOf("lib/progression/leaderboard.ts");
  for (const marker of [
    "await requireClassroomMember(classroomId, userId)",
    "not exists (select 1 from user_capabilities",
    "coalesce(p.leaderboard_visible, true)",
    "m.revoked_at is null",
    "m.role = 'student'",
    "weekStartOf",
  ]) {
    assert.ok(board.includes(marker), `lib/progression/leaderboard.ts kehilangan: ${marker}`);
  }
  const history = sourceOf("lib/exam/history.ts");
  assert.equal((history.match(/eq\(examResults\.userId, userId\)/g) ?? []).length, 2);
  const award = sourceOf("lib/progression/award.ts");
  assert.ok(award.includes("select pg_advisory_xact_lock(hashtext("));
  assert.ok(award.includes("onConflictDoNothing({ target: [xpLedger.userId, xpLedger.eventKey] })"));
  const examsRoute = sourceOf("app/api/me/exams/route.ts");
  assert.ok(examsRoute.includes('withUser("Get exam history"'));
  assert.ok(examsRoute.includes("getExamHistory(userId)"));
  const profileRoute = sourceOf("app/api/me/profile/route.ts");
  assert.ok(profileRoute.includes("patchLearnerProfile(userId"));
  assert.ok(profileRoute.includes("profilePatchSchema"));
});

test("laporan soal: wajib anggota aktif dan soal berasal dari versi konteks yang sama", () => {
  const issues = sourceOf("lib/adventure/issues.ts");
  assert.ok(issues.includes("requireLearningContextAccess(input.contextId, userId"));
  assert.ok(issues.includes("eq(items.versionId, context.versionId)"));
  assert.equal(typeof reportIssue, "function");
});
