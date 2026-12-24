// lib/authz/index.ts
// Guard otorisasi berbasis database (jangan pernah percaya klaim peran di JWT).
import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { apiError } from "@/lib/api-response";
import {
  classMemberships,
  classPublications,
  classrooms,
  db,
  learningContexts,
  userCapabilities,
  type DbTx,
} from "@/lib/db";
import type { ApiErrorResponse, UserCapability } from "@/types/eduhub";
import { AuthzError, isValidUuid, safeInternalRedirectPath } from "./errors";
import {
  extractJobRunnerToken,
  requireJobRunnerRequest,
  verifyJobRunnerSecret,
} from "./job-runner";
import {
  assertClassroomMemberAccess,
  assertClassroomOwnerAccess,
  assertLearningContextAccess,
  assertTeacherCapability,
  type ClassroomMembershipRecord,
  type LearningContextAccessRecord,
} from "./policy";

export {
  AuthzError,
  extractJobRunnerToken,
  isValidUuid,
  requireJobRunnerRequest,
  safeInternalRedirectPath,
  verifyJobRunnerSecret,
};
export type { ClassroomMembershipRecord, LearningContextAccessRecord };

// Mendukung klien HTTP `db` maupun transaksi interaktif `tx` dari withTransaction().
type QueryClient = Pick<typeof db, "select"> | Pick<DbTx, "select">;

function normalizeRole(role: string): "owner" | "student" | null {
  if (role === "owner" || role === "student") return role;
  return null;
}

function normalizeMode(mode: string): "personal" | "classroom" | null {
  if (mode === "personal" || mode === "classroom") return mode;
  return null;
}

export async function requireSessionUser(): Promise<{ userId: string }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId || !isValidUuid(userId)) {
    throw new AuthzError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
  }
  return { userId };
}

export async function hasCapability(
  userId: string,
  capability: UserCapability,
  client: QueryClient = db
): Promise<boolean> {
  if (!isValidUuid(userId)) return false;
  const rows = await client
    .select({ capability: userCapabilities.capability })
    .from(userCapabilities)
    .where(
      and(
        eq(userCapabilities.userId, userId),
        eq(userCapabilities.capability, capability)
      )
    )
    .limit(1);
  return rows.length > 0;
}

export async function requireTeacherCapability(
  userId: string,
  client: QueryClient = db
): Promise<{ userId: string; capability: "teacher" }> {
  const granted = await hasCapability(userId, "teacher", client);
  assertTeacherCapability(userId, granted);
  return { userId, capability: "teacher" };
}

/** Dijawab 404 supaya keberadaan dashboard superadmin tidak bocor. */
export async function requireSuperadmin(userId: string): Promise<void> {
  if (!(await hasCapability(userId, "superadmin"))) {
    throw new AuthzError(404, "NOT_FOUND", "Halaman tidak ditemukan.");
  }
}

export async function getActiveClassroomMembership(
  classroomId: string,
  userId: string,
  client: QueryClient = db
): Promise<ClassroomMembershipRecord | null> {
  if (!isValidUuid(classroomId) || !isValidUuid(userId)) return null;
  const rows = await client
    .select({
      classroomId: classMemberships.classroomId,
      userId: classMemberships.userId,
      role: classMemberships.role,
      revokedAt: classMemberships.revokedAt,
      classroomOwnerId: classrooms.ownerId,
      classroomArchivedAt: classrooms.archivedAt,
    })
    .from(classMemberships)
    .innerJoin(classrooms, eq(classrooms.id, classMemberships.classroomId))
    .where(
      and(
        eq(classMemberships.classroomId, classroomId),
        eq(classMemberships.userId, userId),
        isNull(classMemberships.revokedAt)
      )
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  const role = normalizeRole(row.role);
  if (!role) return null;
  return { ...row, role };
}

export async function requireClassroomMember(
  classroomId: string,
  userId: string,
  options?: { allowArchived?: boolean },
  client: QueryClient = db
): Promise<ClassroomMembershipRecord> {
  const membership = await getActiveClassroomMembership(classroomId, userId, client);
  return assertClassroomMemberAccess(membership, options);
}

export async function requireClassroomOwner(
  classroomId: string,
  userId: string,
  options?: { allowArchived?: boolean },
  client: QueryClient = db
): Promise<ClassroomMembershipRecord> {
  const [granted, membership] = await Promise.all([
    hasCapability(userId, "teacher", client),
    getActiveClassroomMembership(classroomId, userId, client),
  ]);
  return assertClassroomOwnerAccess({
    userId,
    hasTeacherCapability: granted,
    membership,
    allowArchived: options?.allowArchived,
  });
}

export async function requireLearningContextAccess(
  contextId: string,
  userId: string,
  options?: { allowArchivedPublication?: boolean },
  client: QueryClient = db
): Promise<LearningContextAccessRecord> {
  if (!isValidUuid(contextId) || !isValidUuid(userId)) {
    throw new AuthzError(404, "NOT_FOUND", "Petualangan belajar tidak ditemukan.");
  }
  const rows = await client
    .select({
      id: learningContexts.id,
      learnerId: learningContexts.learnerId,
      versionId: learningContexts.versionId,
      publicationId: learningContexts.publicationId,
      mode: learningContexts.mode,
      classroomId: classPublications.classroomId,
      publicationArchivedAt: classPublications.archivedAt,
    })
    .from(learningContexts)
    .leftJoin(
      classPublications,
      eq(classPublications.id, learningContexts.publicationId)
    )
    .where(
      and(
        eq(learningContexts.id, contextId),
        eq(learningContexts.learnerId, userId)
      )
    )
    .limit(1);

  const row = rows[0];
  const mode = row ? normalizeMode(row.mode) : null;
  const context: LearningContextAccessRecord | null =
    row && mode ? { ...row, mode } : null;

  const membership =
    context?.mode === "classroom" && context.classroomId
      ? await getActiveClassroomMembership(context.classroomId, userId, client)
      : null;

  return assertLearningContextAccess({
    userId,
    context,
    membership,
    allowArchivedPublication: options?.allowArchivedPublication,
  });
}

export function authzErrorResponse(error: AuthzError): NextResponse<ApiErrorResponse> {
  return apiError(error.status, error.code, error.message);
}
