import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { fakeQueryClient } from "./helpers/sql-eval.ts";

register("./helpers/register.mjs", import.meta.url);
await new Promise((done) => setImmediate(done));
const { AuthzError, authzErrorResponse, hasCapability, requireClassroomMember, requireClassroomOwner, requireLearningContextAccess, requireTeacherCapability } =
  await import("../lib/authz/index.ts");

const TEACHER = "10000000-0000-4000-8000-000000000001";
const NARA = "10000000-0000-4000-8000-000000000002";
const BIMA = "10000000-0000-4000-8000-000000000003";
const OUTSIDER = "10000000-0000-4000-8000-000000000004";
const CLASSROOM = "20000000-0000-4000-8000-000000000001";
const OTHER_CLASS = "20000000-0000-4000-8000-000000000002";
const PERSONAL = "30000000-0000-4000-8000-000000000001";
const CLASS_CONTEXT = "30000000-0000-4000-8000-000000000002";
const PUBLICATION = "40000000-0000-4000-8000-000000000001";

function fixture(opts?: { revoked?: boolean; archived?: boolean; archivedPublication?: boolean }) {
  const client = fakeQueryClient({
    user_capabilities: [{ userId: TEACHER, capability: "teacher" }],
    classrooms: [
      { id: CLASSROOM, ownerId: TEACHER, archivedAt: opts?.archived ? new Date() : null },
      { id: OTHER_CLASS, ownerId: OUTSIDER, archivedAt: null },
    ],
    class_memberships: [
      { classroomId: CLASSROOM, userId: TEACHER, role: "owner", revokedAt: null },
      { classroomId: CLASSROOM, userId: NARA, role: "student", revokedAt: opts?.revoked ? new Date() : null },
      { classroomId: OTHER_CLASS, userId: OUTSIDER, role: "owner", revokedAt: null },
    ],
    class_publications: [{ id: PUBLICATION, classroomId: CLASSROOM, archivedAt: opts?.archivedPublication ? new Date() : null }],
    learning_contexts: [
      { id: PERSONAL, learnerId: NARA, versionId: "v1", publicationId: null, mode: "personal" },
      { id: CLASS_CONTEXT, learnerId: NARA, versionId: "v1", publicationId: PUBLICATION, mode: "classroom" },
    ],
  });
  return client;
}

function statusOf(fn: () => Promise<unknown>): Promise<number | null> {
  return fn().then(
    () => null,
    (error: unknown) => (error instanceof AuthzError ? error.status : Promise.reject(error))
  );
}

test("T19/T21: orang luar menukar ID kelas atau konteks belajar ditolak 404 tanpa membocorkan keberadaan data", async () => {
  const reader = fixture();
  assert.equal(await statusOf(() => requireClassroomMember(CLASSROOM, OUTSIDER, undefined, reader)), 404);
  assert.equal(await statusOf(() => requireLearningContextAccess(PERSONAL, OUTSIDER, undefined, reader)), 404);
  assert.equal(await statusOf(() => requireLearningContextAccess(CLASS_CONTEXT, BIMA, undefined, reader)), 404);
  assert.equal(await statusOf(() => requireLearningContextAccess(CLASS_CONTEXT, TEACHER, undefined, reader)), 404);
});

test("T20: pencabutan keanggotaan langsung menolak akses lanjutan meski konteks dan sesi tetap ada", async () => {
  const active = fixture();
  const context = await requireLearningContextAccess(CLASS_CONTEXT, NARA, undefined, active);
  assert.equal(context.id, CLASS_CONTEXT);

  const revoked = fixture({ revoked: true });
  assert.equal(await statusOf(() => requireClassroomMember(CLASSROOM, NARA, undefined, revoked)), 404);
  assert.equal(await statusOf(() => requireLearningContextAccess(CLASS_CONTEXT, NARA, undefined, revoked)), 404);
});

test("T21/T25: guru hanya mengelola kelas miliknya dan tidak mewarisi hak guru dari keanggotaan kelas lain", async () => {
  const reader = fixture();
  assert.equal((await requireClassroomOwner(CLASSROOM, TEACHER, undefined, reader)).role, "owner");
  assert.equal(await statusOf(() => requireClassroomOwner(OTHER_CLASS, TEACHER, undefined, reader)), 404);
  assert.equal(await statusOf(() => requireClassroomOwner(CLASSROOM, NARA, undefined, reader)), 403);
  assert.equal(await statusOf(() => requireTeacherCapability(NARA, reader)), 403);
  assert.equal(await hasCapability(NARA, "superadmin", reader), false);
  assert.equal(await hasCapability(TEACHER, "teacher", reader), true);
});

test("chat kelas: orang luar dan murid yang dicabut ditolak, moderator wajib guru pemilik", async () => {
  const reader = fixture();
  assert.equal(await statusOf(() => requireClassroomMember(CLASSROOM, OUTSIDER, undefined, reader)), 404);
  assert.equal(await statusOf(() => requireClassroomOwner(CLASSROOM, NARA, undefined, reader)), 403);
  const revoked = fixture({ revoked: true });
  assert.equal(await statusOf(() => requireClassroomMember(CLASSROOM, NARA, undefined, revoked)), 404);
});

test("publikasi terarsip menolak sesi baru, tetapi progres lama tetap bisa dibaca", async () => {
  const archived = fixture({ archivedPublication: true });
  assert.equal(await statusOf(() => requireLearningContextAccess(CLASS_CONTEXT, NARA, undefined, archived)), 404);
  assert.equal(
    (await requireLearningContextAccess(CLASS_CONTEXT, NARA, { allowArchivedPublication: true }, archived)).id,
    CLASS_CONTEXT
  );
  const archivedRoom = fixture({ archived: true });
  assert.equal(await statusOf(() => requireClassroomMember(CLASSROOM, NARA, undefined, archivedRoom)), 404);
  assert.equal(
    (await requireClassroomMember(CLASSROOM, NARA, { allowArchived: true }, archivedRoom)).classroomId,
    CLASSROOM
  );
});

test("AuthzError dipetakan ke amplop error standar tanpa membocorkan detail internal", () => {
  const response = authzErrorResponse(new AuthzError(404, "NOT_FOUND", "Kelas tidak ditemukan."));
  assert.equal(response.status, 404);
  return response.json().then((body: Record<string, unknown>) => {
    const error = body.error as Record<string, unknown>;
    assert.equal(error.code, "NOT_FOUND");
    assert.equal(error.message, "Kelas tidak ditemukan.");
  });
});

function sourceOf(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

test("pengecekan akses tidak bisa dilepas dari layanan tanpa menggagalkan pengujian", () => {
  const guards: [string, string[]][] = [
    ["lib/classroom/chat.ts", ["requireClassroomMember", "requireClassroomOwner", "sharesContact", "membership.role !== \"owner\""]],
    ["lib/classroom/service.ts", ["requireTeacherCapability", "requireClassroomOwner", "requireClassroomMember", "member?.revokedAt"]],
    ["lib/adventure/generation.ts", ["requireOwnJob", "eq(generationJobs.actorId, userId)", "eq(materials.userId, userId)"]],
    ["lib/adventure/draft.ts", ["getDraft", "patchDraft", "activateAdventure"]],
    ["lib/assessment/sessions.ts", ["requireLearningContextAccess", "for(\"update\")", "eventKey"]],
    ["lib/progression/leaderboard.ts", ["requireClassroomMember", "not exists (select 1 from user_capabilities", "coalesce(p.leaderboard_visible, true)", "m.revoked_at is null"]],
    ["lib/exam/history.ts", ["eq(examResults.userId, userId)"]],
    ["lib/progression/profile.ts", ["profilePatchSchema", "leaderboardVisible"]],
    ["app/api/admin/chat-reports/[messageId]/route.ts", ["requireSuperadmin", "auditEvents", "eraseMessage", "resolveReports"]],
    ["app/api/generations/[id]/retry/route.ts", ["assertNoActiveJob", "checkGenerationDailyQuotas"]],
    ["app/api/activities/[id]/check/route.ts", ["enforceLimit(request, \"activityCheck\", userId)"]],
  ];
  for (const [file, markers] of guards) {
    const code = sourceOf(file);
    for (const marker of markers) {
      assert.ok(code.includes(marker), `${file} kehilangan pengecekan wajib: ${marker}`);
    }
  }
});
