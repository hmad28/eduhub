// lib/authz/policy.ts
// Evaluator kebijakan otorisasi murni (tanpa I/O DB) agar mudah diaudit & diuji unit.
import { AuthzError } from "./errors.ts";

export interface ClassroomMembershipRecord {
  classroomId: string;
  userId: string;
  role: "owner" | "student";
  revokedAt: Date | null;
  classroomOwnerId: string;
  classroomArchivedAt: Date | null;
}

export interface LearningContextAccessRecord {
  id: string;
  learnerId: string;
  versionId: string;
  publicationId: string | null;
  mode: "personal" | "classroom";
  classroomId: string | null;
  publicationArchivedAt: Date | null;
}

export function assertTeacherCapability(userId: string, hasCapability: boolean): void {
  if (!userId) {
    throw new AuthzError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
  }
  if (!hasCapability) {
    throw new AuthzError(
      403,
      "FORBIDDEN",
      "Akses ditolak. Akun ini tidak memiliki izin guru."
    );
  }
}

export function assertClassroomMemberAccess(
  membership: ClassroomMembershipRecord | null,
  options?: { allowArchived?: boolean }
): ClassroomMembershipRecord {
  if (!membership || membership.revokedAt !== null) {
    throw new AuthzError(404, "NOT_FOUND", "Kelas tidak ditemukan.");
  }
  if (!options?.allowArchived && membership.classroomArchivedAt !== null) {
    throw new AuthzError(404, "NOT_FOUND", "Kelas telah diarsipkan.");
  }
  return membership;
}

export function assertClassroomOwnerAccess(input: {
  userId: string;
  hasTeacherCapability: boolean;
  membership: ClassroomMembershipRecord | null;
  allowArchived?: boolean;
}): ClassroomMembershipRecord {
  assertTeacherCapability(input.userId, input.hasTeacherCapability);
  const membership = assertClassroomMemberAccess(input.membership, {
    allowArchived: input.allowArchived,
  });
  if (
    membership.role !== "owner" ||
    membership.classroomOwnerId !== input.userId
  ) {
    throw new AuthzError(
      403,
      "FORBIDDEN",
      "Akses ditolak. Hanya guru pemilik kelas yang dapat melakukan aksi ini."
    );
  }
  return membership;
}

export function assertLearningContextAccess(input: {
  userId: string;
  context: LearningContextAccessRecord | null;
  membership: ClassroomMembershipRecord | null;
  allowArchivedPublication?: boolean;
}): LearningContextAccessRecord {
  const { userId, context, membership } = input;
  if (!userId) {
    throw new AuthzError(401, "UNAUTHORIZED", "Silakan login terlebih dahulu.");
  }
  if (!context || context.learnerId !== userId) {
    throw new AuthzError(404, "NOT_FOUND", "Petualangan belajar tidak ditemukan.");
  }
  if (context.mode === "personal") {
    if (context.publicationId !== null) {
      throw new AuthzError(404, "NOT_FOUND", "Petualangan belajar tidak ditemukan.");
    }
    return context;
  }
  if (!context.publicationId || !context.classroomId) {
    throw new AuthzError(404, "NOT_FOUND", "Petualangan belajar tidak ditemukan.");
  }
  // Keanggotaan kelas wajib aktif pada setiap baca/tulis (cabut akses langsung berlaku).
  assertClassroomMemberAccess(membership, { allowArchived: true });
  if (
    !input.allowArchivedPublication &&
    context.publicationArchivedAt !== null
  ) {
    throw new AuthzError(404, "NOT_FOUND", "Penugasan kelas telah diarsipkan.");
  }
  return context;
}
