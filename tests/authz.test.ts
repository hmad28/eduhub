import test from "node:test";
import assert from "node:assert/strict";
import {
  AuthzError,
  isValidUuid,
  safeInternalRedirectPath,
} from "../lib/authz/errors.ts";
import {
  assertClassroomMemberAccess,
  assertClassroomOwnerAccess,
  assertLearningContextAccess,
  assertTeacherCapability,
  type ClassroomMembershipRecord,
  type LearningContextAccessRecord,
} from "../lib/authz/policy.ts";

const TEACHER_ID = "11111111-1111-4111-8111-111111111111";
const STUDENT_ID = "22222222-2222-4222-8222-222222222222";
const OUTSIDER_ID = "33333333-3333-4333-8333-333333333333";
const CLASS_ID = "44444444-4444-4444-8444-444444444444";
const VERSION_ID = "55555555-5555-4555-8555-555555555555";
const PUB_ID = "66666666-6666-4666-8666-666666666666";
const CONTEXT_ID = "77777777-7777-4777-8777-777777777777";

function member(overrides: Partial<ClassroomMembershipRecord> = {}): ClassroomMembershipRecord {
  return {
    classroomId: CLASS_ID,
    userId: STUDENT_ID,
    role: "student",
    revokedAt: null,
    classroomOwnerId: TEACHER_ID,
    classroomArchivedAt: null,
    ...overrides,
  };
}

function context(overrides: Partial<LearningContextAccessRecord> = {}): LearningContextAccessRecord {
  return {
    id: CONTEXT_ID,
    learnerId: STUDENT_ID,
    versionId: VERSION_ID,
    publicationId: PUB_ID,
    mode: "classroom",
    classroomId: CLASS_ID,
    publicationArchivedAt: null,
    ...overrides,
  };
}

test("isValidUuid accepts UUIDs and rejects malformed strings", () => {
  assert.equal(isValidUuid(TEACHER_ID), true);
  assert.equal(isValidUuid("not-a-uuid"), false);
  assert.equal(isValidUuid("11111111-1111-4111-8111-111111111111' OR 1=1"), false);
  assert.equal(isValidUuid(""), false);
});

test("safeInternalRedirectPath allows relative paths and blocks open redirects", () => {
  assert.equal(safeInternalRedirectPath("/learn/new"), "/learn/new");
  assert.equal(safeInternalRedirectPath("/teacher/classes/abc?tab=1"), "/teacher/classes/abc?tab=1");
  assert.equal(safeInternalRedirectPath("//evil.example/phish"), "/dashboard");
  assert.equal(safeInternalRedirectPath("https://evil.example"), "/dashboard");
  assert.equal(safeInternalRedirectPath("/\\evil.example"), "/dashboard");
  assert.equal(safeInternalRedirectPath("/ok\r\nSet-Cookie: bad"), "/dashboard");
  assert.equal(safeInternalRedirectPath(null, ""), "");
});

test("assertTeacherCapability enforces DB capability", () => {
  assert.doesNotThrow(() => assertTeacherCapability(TEACHER_ID, true));
  assert.throws(
    () => assertTeacherCapability(STUDENT_ID, false),
    (err: unknown) => err instanceof AuthzError && err.status === 403 && err.code === "FORBIDDEN"
  );
  assert.throws(
    () => assertTeacherCapability("", false),
    (err: unknown) => err instanceof AuthzError && err.status === 401
  );
});

test("assertClassroomMemberAccess blocks missing, revoked, and archived classes", () => {
  assert.equal(assertClassroomMemberAccess(member()).userId, STUDENT_ID);
  assert.throws(
    () => assertClassroomMemberAccess(null),
    (err: unknown) => err instanceof AuthzError && err.status === 404
  );
  assert.throws(
    () => assertClassroomMemberAccess(member({ revokedAt: new Date() })),
    (err: unknown) => err instanceof AuthzError && err.status === 404
  );
  assert.throws(
    () => assertClassroomMemberAccess(member({ classroomArchivedAt: new Date() })),
    (err: unknown) => err instanceof AuthzError && err.status === 404
  );
  assert.equal(
    assertClassroomMemberAccess(member({ classroomArchivedAt: new Date() }), {
      allowArchived: true,
    }).userId,
    STUDENT_ID
  );
});

test("assertClassroomOwnerAccess requires teacher capability, owner role, and matching ownerId", () => {
  const ownerMembership = member({ userId: TEACHER_ID, role: "owner" });
  assert.equal(
    assertClassroomOwnerAccess({
      userId: TEACHER_ID,
      hasTeacherCapability: true,
      membership: ownerMembership,
    }).role,
    "owner"
  );
  // Revoked teacher capability must block owner mutations.
  assert.throws(
    () =>
      assertClassroomOwnerAccess({
        userId: TEACHER_ID,
        hasTeacherCapability: false,
        membership: ownerMembership,
      }),
    (err: unknown) => err instanceof AuthzError && err.status === 403
  );
  // Student with teacher capability in another class cannot manage this classroom.
  assert.throws(
    () =>
      assertClassroomOwnerAccess({
        userId: STUDENT_ID,
        hasTeacherCapability: true,
        membership: member(),
      }),
    (err: unknown) => err instanceof AuthzError && err.status === 403
  );
});

test("assertLearningContextAccess isolates personal and classroom contexts and enforces revocation", () => {
  // Personal context owned by student passes without membership.
  assert.equal(
    assertLearningContextAccess({
      userId: STUDENT_ID,
      context: context({ mode: "personal", publicationId: null, classroomId: null }),
      membership: null,
    }).mode,
    "personal"
  );
  // Outsider or teacher cannot read another student's personal context.
  assert.throws(
    () =>
      assertLearningContextAccess({
        userId: TEACHER_ID,
        context: context({ mode: "personal", publicationId: null, classroomId: null }),
        membership: null,
      }),
    (err: unknown) => err instanceof AuthzError && err.status === 404
  );
  // Active classroom student can access active publication.
  assert.equal(
    assertLearningContextAccess({
      userId: STUDENT_ID,
      context: context(),
      membership: member(),
    }).id,
    CONTEXT_ID
  );
  // Revoked classroom member is immediately denied even if context belongs to them.
  assert.throws(
    () =>
      assertLearningContextAccess({
        userId: STUDENT_ID,
        context: context(),
        membership: member({ revokedAt: new Date() }),
      }),
    (err: unknown) => err instanceof AuthzError && err.status === 404
  );
  // Outsider denied on classroom context.
  assert.throws(
    () =>
      assertLearningContextAccess({
        userId: OUTSIDER_ID,
        context: context(),
        membership: null,
      }),
    (err: unknown) => err instanceof AuthzError && err.status === 404
  );
  // Archived publication blocked unless explicitly permitted (e.g. completing in-flight attempt).
  assert.throws(
    () =>
      assertLearningContextAccess({
        userId: STUDENT_ID,
        context: context({ publicationArchivedAt: new Date() }),
        membership: member(),
      }),
    (err: unknown) => err instanceof AuthzError && err.status === 404
  );
  assert.equal(
    assertLearningContextAccess({
      userId: STUDENT_ID,
      context: context({ publicationArchivedAt: new Date() }),
      membership: member(),
      allowArchivedPublication: true,
    }).id,
    CONTEXT_ID
  );
});
