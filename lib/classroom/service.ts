// lib/classroom/service.ts
// Kelas, undangan, penugasan, dan progres. Semua cek akses dibaca langsung dari database.
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  adventures,
  adventureVersions,
  auditEvents,
  classInvites,
  classMemberships,
  classPublications,
  classrooms,
  db,
  items,
  learningContexts,
  nodeProgress,
  nodes,
  topicEvidence,
  topics,
  users,
  withTransaction,
  type DbTx,
} from "@/lib/db";
import {
  isValidUuid,
  requireClassroomMember,
  requireClassroomOwner,
  requireTeacherCapability,
} from "@/lib/authz";
import { evidenceStatus } from "@/lib/progression/evidence";
import { nicknameOf } from "@/lib/progression/leaderboard-rules";
import { ServiceError } from "@/lib/service-error";
import type {
  AdventureThemeId,
  ClassProgressDTO,
  ClassroomDetailDTO,
  ClassroomPublicationDTO,
  ClassroomSummaryDTO,
} from "@/types/eduhub";
import { createInviteCode, digestInviteCode } from "./invite-code";

type Reader = Pick<typeof db, "select"> | Pick<DbTx, "select">;

async function audit(
  tx: DbTx,
  entry: { actorId: string; action: string; targetType: string; targetId: string; classId: string; requestId: string }
) {
  await tx.insert(auditEvents).values(entry);
}

export async function listClassrooms(userId: string): Promise<ClassroomSummaryDTO[]> {
  const rows = await db
    .select({
      id: classrooms.id,
      name: classrooms.name,
      description: classrooms.description,
      role: classMemberships.role,
      archivedAt: classrooms.archivedAt,
      memberCount: sql<number>`(select count(*)::int from class_memberships m where m.classroom_id = ${classrooms.id} and m.role = 'student' and m.revoked_at is null)`,
      publicationCount: sql<number>`(select count(*)::int from class_publications p where p.classroom_id = ${classrooms.id} and p.archived_at is null)`,
      unreadMessages: sql<number>`(select count(*)::int from class_messages c where c.classroom_id = ${classrooms.id} and c.sender_id <> ${userId} and c.deleted_at is null and c.created_at > coalesce(${classMemberships.chatReadAt}, ${classMemberships.joinedAt}))`,
    })
    .from(classMemberships)
    .innerJoin(classrooms, eq(classrooms.id, classMemberships.classroomId))
    .where(
      and(
        eq(classMemberships.userId, userId),
        isNull(classMemberships.revokedAt),
        isNull(classrooms.archivedAt)
      )
    )
    .orderBy(desc(classMemberships.joinedAt));

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    role: r.role === "owner" ? "owner" : "student",
    // Siswa tidak melihat jumlah maupun daftar anggota lain.
    memberCount: r.role === "owner" ? Number(r.memberCount) : null,
    publicationCount: Number(r.publicationCount),
    unreadMessages: Number(r.unreadMessages),
    archivedAt: r.archivedAt?.toISOString() ?? null,
  }));
}

export async function createClassroom(
  userId: string,
  input: { name: string; description?: string; requestId: string }
): Promise<{ id: string; code: string }> {
  await requireTeacherCapability(userId);
  const code = createInviteCode();
  return withTransaction(async (tx) => {
    const [room] = await tx
      .insert(classrooms)
      .values({ ownerId: userId, name: input.name, description: input.description ?? null })
      .returning({ id: classrooms.id });
    await tx.insert(classMemberships).values({ classroomId: room.id, userId, role: "owner" });
    await tx.insert(classInvites).values({ classroomId: room.id, codeDigest: digestInviteCode(code) });
    await audit(tx, {
      actorId: userId,
      action: "classroom.create",
      targetType: "classroom",
      targetId: room.id,
      classId: room.id,
      requestId: input.requestId,
    });
    return { id: room.id, code };
  });
}

export async function rotateInvite(
  userId: string,
  classroomId: string,
  requestId: string
): Promise<{ code: string }> {
  await requireClassroomOwner(classroomId, userId);
  const code = createInviteCode();
  await withTransaction(async (tx) => {
    await tx.select({ id: classrooms.id }).from(classrooms).where(eq(classrooms.id, classroomId)).for("update");
    await tx
      .update(classInvites)
      .set({ revokedAt: new Date() })
      .where(and(eq(classInvites.classroomId, classroomId), isNull(classInvites.revokedAt)));
    await tx.insert(classInvites).values({ classroomId, codeDigest: digestInviteCode(code) });
    await audit(tx, {
      actorId: userId,
      action: "invite.rotate",
      targetType: "classroom",
      targetId: classroomId,
      classId: classroomId,
      requestId,
    });
  });
  return { code };
}

export async function joinClassroom(
  userId: string,
  code: string
): Promise<{ classroomId: string; name: string; alreadyMember: boolean }> {
  const digest = digestInviteCode(code);
  return withTransaction(async (tx) => {
    const [invite] = await tx
      .select({ classroomId: classInvites.classroomId, name: classrooms.name })
      .from(classInvites)
      .innerJoin(classrooms, eq(classrooms.id, classInvites.classroomId))
      .where(
        and(
          eq(classInvites.codeDigest, digest),
          isNull(classInvites.revokedAt),
          isNull(classrooms.archivedAt),
          sql`(${classInvites.expiresAt} is null or ${classInvites.expiresAt} > now())`
        )
      )
      .limit(1);
    if (!invite) {
      throw new ServiceError(404, "NOT_FOUND", "Kodenya nggak ketemu. Cek lagi hurufnya, ya.");
    }
    const [member] = await tx
      .select({ revokedAt: classMemberships.revokedAt })
      .from(classMemberships)
      .where(
        and(
          eq(classMemberships.classroomId, invite.classroomId),
          eq(classMemberships.userId, userId)
        )
      )
      .for("update");
    if (member?.revokedAt) {
      // Kode lama tidak boleh mengembalikan akses murid yang sudah dikeluarkan guru.
      throw new ServiceError(409, "CONFLICT", "Kamu sudah dikeluarkan dari kelas ini. Hubungi gurumu.");
    }
    if (!member) {
      await tx
        .insert(classMemberships)
        .values({ classroomId: invite.classroomId, userId, role: "student" })
        .onConflictDoNothing();
    }
    return { classroomId: invite.classroomId, name: invite.name, alreadyMember: Boolean(member) };
  });
}

async function listPublications(
  classroomId: string,
  learnerId: string | null,
  includeArchived: boolean,
  client: Reader = db
): Promise<ClassroomPublicationDTO[]> {
  const rows = await client
    .select({
      publicationId: classPublications.id,
      adventureId: adventures.id,
      versionId: classPublications.versionId,
      title: adventures.title,
      theme: adventureVersions.theme,
      publishedAt: classPublications.publishedAt,
      archivedAt: classPublications.archivedAt,
      total: sql<number>`(select count(*)::int from nodes n where n.version_id = ${classPublications.versionId} and n.required)`,
    })
    .from(classPublications)
    .innerJoin(adventureVersions, eq(adventureVersions.id, classPublications.versionId))
    .innerJoin(adventures, eq(adventures.id, adventureVersions.adventureId))
    .where(
      and(
        eq(classPublications.classroomId, classroomId),
        includeArchived ? undefined : isNull(classPublications.archivedAt)
      )
    )
    .orderBy(desc(classPublications.publishedAt));

  const ids = rows.map((r) => r.publicationId);
  const mine =
    learnerId && ids.length
      ? await client
          .select({
            contextId: learningContexts.id,
            publicationId: learningContexts.publicationId,
            completedAt: learningContexts.completedAt,
            done: sql<number>`(select count(*)::int from node_progress p join nodes n on n.id = p.node_id where p.context_id = learning_contexts.id and n.required and p.first_completed_at is not null)`,
          })
          .from(learningContexts)
          .where(
            and(
              eq(learningContexts.learnerId, learnerId),
              inArray(learningContexts.publicationId, ids)
            )
          )
      : [];

  return rows.map((r) => {
    const own = mine.find((m) => m.publicationId === r.publicationId);
    return {
      publicationId: r.publicationId,
      adventureId: r.adventureId,
      versionId: r.versionId,
      title: r.title,
      theme: r.theme as AdventureThemeId,
      publishedAt: r.publishedAt.toISOString(),
      archivedAt: r.archivedAt?.toISOString() ?? null,
      contextId: own?.contextId ?? null,
      completedNodes: Number(own?.done ?? 0),
      totalRequiredNodes: Number(r.total),
      completedAt: own?.completedAt?.toISOString() ?? null,
    };
  });
}

export async function getClassroomDetail(
  userId: string,
  classroomId: string
): Promise<ClassroomDetailDTO> {
  const membership = await requireClassroomMember(classroomId, userId);
  const isOwner = membership.role === "owner";
  const [room] = await db
    .select({
      name: classrooms.name,
      description: classrooms.description,
      teacherName: users.name,
      memberCount: sql<number>`(select count(*)::int from class_memberships m where m.classroom_id = ${classrooms.id} and m.role = 'student' and m.revoked_at is null)`,
      unreadMessages: sql<number>`(select count(*)::int from class_messages c join class_memberships m on m.classroom_id = c.classroom_id and m.user_id = ${userId} where c.classroom_id = ${classrooms.id} and c.sender_id <> ${userId} and c.deleted_at is null and c.created_at > coalesce(m.chat_read_at, m.joined_at))`,
      activeInvites: sql<number>`(select count(*)::int from class_invites i where i.classroom_id = ${classrooms.id} and i.revoked_at is null)`,
    })
    .from(classrooms)
    .innerJoin(users, eq(users.id, classrooms.ownerId))
    .where(eq(classrooms.id, classroomId));
  const publications = await listPublications(classroomId, isOwner ? null : userId, isOwner);
  return {
    id: classroomId,
    name: room.name,
    description: room.description,
    role: membership.role,
    memberCount: isOwner ? Number(room.memberCount) : null,
    publicationCount: publications.filter((p) => !p.archivedAt).length,
    unreadMessages: Number(room.unreadMessages),
    archivedAt: null,
    teacherName: room.teacherName ?? "Guru",
    hasActiveInvite: isOwner && Number(room.activeInvites) > 0,
    publications,
  };
}

export async function publishToClass(
  userId: string,
  classroomId: string,
  input: { adventureId: string; versionId: string; expectedRevision: number; requestId: string }
): Promise<{ publicationId: string; versionId: string }> {
  await requireClassroomOwner(classroomId, userId);
  return withTransaction(async (tx) => {
    const [version] = await tx
      .select({
        id: adventureVersions.id,
        state: adventureVersions.state,
        revisionNo: adventureVersions.revisionNo,
        ownerId: adventures.ownerId,
      })
      .from(adventureVersions)
      .innerJoin(adventures, eq(adventures.id, adventureVersions.adventureId))
      .where(
        and(
          eq(adventureVersions.id, input.versionId),
          eq(adventureVersions.adventureId, input.adventureId),
          isNull(adventures.archivedAt)
        )
      )
      .for("update", { of: adventureVersions });
    if (!version || version.ownerId !== userId) {
      throw new ServiceError(404, "NOT_FOUND", "Petualangan tidak ditemukan.");
    }
    if (version.revisionNo !== input.expectedRevision) {
      throw new ServiceError(409, "CONFLICT", "Isinya baru saja berubah. Tinjau lagi versi terbarunya.");
    }
    if (version.state !== "READY" && version.state !== "PUBLISHED") {
      throw new ServiceError(409, "CONFLICT", "Petualangan ini belum bisa dibagikan ke kelas.");
    }
    const [invalid] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(items)
      .where(and(eq(items.versionId, version.id), sql`${items.verificationStatus} <> 'verified'`));
    if (Number(invalid.count) > 0) {
      throw new ServiceError(422, "UNPROCESSABLE_CONTENT", "Masih ada soal yang perlu diperbaiki.");
    }
    const [existing] = await tx
      .select({ id: classPublications.id })
      .from(classPublications)
      .where(
        and(
          eq(classPublications.classroomId, classroomId),
          eq(classPublications.versionId, version.id),
          isNull(classPublications.archivedAt)
        )
      );
    if (existing) return { publicationId: existing.id, versionId: version.id };

    await tx
      .update(adventureVersions)
      .set({
        state: "PUBLISHED",
        reviewedBy: userId,
        reviewedAt: new Date(),
        reviewedRevision: version.revisionNo,
      })
      .where(eq(adventureVersions.id, version.id));
    const [publication] = await tx
      .insert(classPublications)
      .values({ classroomId, versionId: version.id, publishedBy: userId })
      .returning({ id: classPublications.id });
    await audit(tx, {
      actorId: userId,
      action: "publication.create",
      targetType: "publication",
      targetId: publication.id,
      classId: classroomId,
      requestId: input.requestId,
    });
    return { publicationId: publication.id, versionId: version.id };
  });
}

async function requirePublication(classroomId: string, publicationId: string, client: Reader = db) {
  const [publication] = isValidUuid(publicationId)
    ? await client
        .select()
        .from(classPublications)
        .where(
          and(
            eq(classPublications.id, publicationId),
            eq(classPublications.classroomId, classroomId)
          )
        )
    : [];
  if (!publication) throw new ServiceError(404, "NOT_FOUND", "Penugasan tidak ditemukan.");
  return publication;
}

export async function startPublication(
  userId: string,
  classroomId: string,
  publicationId: string
): Promise<{ contextId: string }> {
  const membership = await requireClassroomMember(classroomId, userId);
  if (membership.role !== "student") {
    throw new ServiceError(409, "CONFLICT", "Hanya murid yang mengerjakan tugas kelas.");
  }
  return withTransaction(async (tx) => {
    const publication = await requirePublication(classroomId, publicationId, tx);
    if (publication.archivedAt) {
      throw new ServiceError(404, "NOT_FOUND", "Tugas ini sudah ditutup gurumu.");
    }
    await tx
      .insert(learningContexts)
      .values({
        learnerId: userId,
        versionId: publication.versionId,
        publicationId,
        mode: "classroom",
      })
      .onConflictDoNothing();
    const [context] = await tx
      .select({ id: learningContexts.id })
      .from(learningContexts)
      .where(
        and(
          eq(learningContexts.learnerId, userId),
          eq(learningContexts.publicationId, publicationId)
        )
      );
    return { contextId: context.id };
  });
}

export async function archivePublication(
  userId: string,
  classroomId: string,
  publicationId: string,
  requestId: string
): Promise<{ publicationId: string }> {
  await requireClassroomOwner(classroomId, userId);
  await withTransaction(async (tx) => {
    const publication = await requirePublication(classroomId, publicationId, tx);
    if (publication.archivedAt) return;
    await tx
      .update(classPublications)
      .set({ archivedAt: new Date() })
      .where(eq(classPublications.id, publicationId));
    await audit(tx, {
      actorId: userId,
      action: "publication.archive",
      targetType: "publication",
      targetId: publicationId,
      classId: classroomId,
      requestId,
    });
  });
  return { publicationId };
}

export async function revokeMember(
  userId: string,
  classroomId: string,
  memberId: string,
  requestId: string
): Promise<{ userId: string }> {
  await requireClassroomOwner(classroomId, userId);
  if (memberId === userId || !isValidUuid(memberId)) {
    throw new ServiceError(400, "INVALID_INPUT", "Murid ini tidak bisa dikeluarkan.");
  }
  await withTransaction(async (tx) => {
    const updated = await tx
      .update(classMemberships)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(classMemberships.classroomId, classroomId),
          eq(classMemberships.userId, memberId),
          eq(classMemberships.role, "student"),
          isNull(classMemberships.revokedAt)
        )
      )
      .returning({ userId: classMemberships.userId });
    if (updated.length === 0) throw new ServiceError(404, "NOT_FOUND", "Murid tidak ditemukan.");
    await audit(tx, {
      actorId: userId,
      action: "member.revoke",
      targetType: "user",
      targetId: memberId,
      classId: classroomId,
      requestId,
    });
  });
  return { userId: memberId };
}

export async function getClassProgress(
  userId: string,
  classroomId: string,
  publicationId: string
): Promise<ClassProgressDTO> {
  await requireClassroomOwner(classroomId, userId);
  const publication = await requirePublication(classroomId, publicationId);

  const [[adventure], topicRows, [required], members] = await Promise.all([
    db
      .select({ title: adventures.title })
      .from(adventureVersions)
      .innerJoin(adventures, eq(adventures.id, adventureVersions.adventureId))
      .where(eq(adventureVersions.id, publication.versionId)),
    db
      .select({ id: topics.id, title: topics.title })
      .from(topics)
      .where(eq(topics.versionId, publication.versionId))
      .orderBy(asc(topics.sortOrder)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(nodes)
      .where(and(eq(nodes.versionId, publication.versionId), eq(nodes.required, true))),
    // Mulai dari daftar anggota aktif, jadi murid yang belum mulai tetap terhitung.
    db
      .select({
        userId: users.id,
        name: users.name,
        contextId: learningContexts.id,
        completedAt: learningContexts.completedAt,
        done: sql<number>`(select count(*)::int from ${nodeProgress} p join ${nodes} n on n.id = p.node_id where p.context_id = ${learningContexts.id} and n.required and p.first_completed_at is not null)`,
      })
      .from(classMemberships)
      .innerJoin(users, eq(users.id, classMemberships.userId))
      .leftJoin(
        learningContexts,
        and(
          eq(learningContexts.learnerId, users.id),
          eq(learningContexts.publicationId, publicationId)
        )
      )
      .where(
        and(
          eq(classMemberships.classroomId, classroomId),
          eq(classMemberships.role, "student"),
          isNull(classMemberships.revokedAt)
        )
      )
      .orderBy(asc(users.name)),
  ]);

  const contextIds = members.flatMap((m) => (m.contextId ? [m.contextId] : []));
  const evidence = contextIds.length
    ? await db.select().from(topicEvidence).where(inArray(topicEvidence.contextId, contextIds))
    : [];

  return {
    publicationId,
    adventureTitle: adventure.title,
    enrolledCount: members.length,
    startedCount: contextIds.length,
    completedCount: members.filter((m) => m.completedAt).length,
    totalRequiredNodes: Number(required.count),
    topicAggregates: topicRows.map((t) => {
      const rows = evidence.filter((e) => e.topicId === t.id && e.observedCount > 0);
      return {
        topicId: t.id,
        title: t.title,
        attemptedStudents: rows.length,
        observedResponses: rows.reduce((sum, e) => sum + e.observedCount, 0),
        correctEquivalent:
          Math.round(rows.reduce((sum, e) => sum + e.correctEquiv, 0) * 100) / 100,
        reviewNeededStudents: rows.filter(
          (e) => evidenceStatus(e.observedCount, e.correctEquiv) === "review_recommended"
        ).length,
      };
    }),
    members: members.map((m) => {
      const weakest = evidence
        .filter((e) => e.contextId === m.contextId && e.observedCount > 0)
        .filter((e) => e.correctEquiv / e.observedCount < 0.8)
        .sort((a, b) => a.correctEquiv / a.observedCount - b.correctEquiv / b.observedCount)[0];
      return {
        userId: m.userId,
        name: m.name ?? nicknameOf(null),
        started: Boolean(m.contextId),
        completedNodes: m.contextId ? Number(m.done) : 0,
        totalRequiredNodes: Number(required.count),
        weakestTopic: topicRows.find((t) => t.id === weakest?.topicId)?.title ?? null,
      };
    }),
  };
}
