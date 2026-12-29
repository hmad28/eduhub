// lib/classroom/chat.ts
// Grup chat kelas. Hanya anggota aktif yang bisa membaca; guru pemilik yang memoderasi.
import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  auditEvents,
  classMemberships,
  classMessageReports,
  classMessages,
  classrooms,
  db,
  users,
} from "@/lib/db";
import { isValidUuid, requireClassroomMember, requireClassroomOwner } from "@/lib/authz";
import { avatarOf, nicknameOf } from "@/lib/progression/leaderboard-rules";
import { ServiceError } from "@/lib/service-error";
import type { ChatReportReason, ClassChatDTO } from "@/types/eduhub";
import { cleanMessage, MESSAGE_MAX, sharesContact } from "./chat-rules";

const PAGE_SIZE = 50;
const missing = () => new ServiceError(404, "NOT_FOUND", "Pesan tidak ditemukan.");

async function audit(actorId: string, action: string, targetType: string, targetId: string, classId: string) {
  await db.insert(auditEvents).values({ actorId, action, targetType, targetId, classId, requestId: randomUUID() });
}

async function roomState(classroomId: string, userId: string) {
  const [row] = await db
    .select({ name: classrooms.name, enabled: classrooms.chatEnabled, mutedAt: classMemberships.chatMutedAt })
    .from(classrooms)
    .innerJoin(classMemberships, and(eq(classMemberships.classroomId, classrooms.id), eq(classMemberships.userId, userId)))
    .where(eq(classrooms.id, classroomId));
  return row;
}

async function findMessage(classroomId: string, messageId: string) {
  if (!isValidUuid(messageId)) throw missing();
  const [message] = await db
    .select()
    .from(classMessages)
    .where(and(eq(classMessages.id, messageId), eq(classMessages.classroomId, classroomId)));
  if (!message) throw missing();
  return message;
}

export async function getChat(userId: string, classroomId: string, beforeId?: string): Promise<ClassChatDTO> {
  const membership = await requireClassroomMember(classroomId, userId);
  const isTeacher = membership.role === "owner";
  if (beforeId) await findMessage(classroomId, beforeId);

  const [room, rows] = await Promise.all([
    roomState(classroomId, userId),
    db
      .select({
        id: classMessages.id,
        senderId: classMessages.senderId,
        senderName: users.name,
        senderMutedAt: classMemberships.chatMutedAt,
        body: classMessages.body,
        createdAt: classMessages.createdAt,
        deletedAt: classMessages.deletedAt,
      })
      .from(classMessages)
      .innerJoin(users, eq(users.id, classMessages.senderId))
      .leftJoin(
        classMemberships,
        and(eq(classMemberships.classroomId, classMessages.classroomId), eq(classMemberships.userId, classMessages.senderId))
      )
      .where(and(eq(classMessages.classroomId, classroomId), beforeId ? sql`(${classMessages.createdAt}, ${classMessages.id}) < (select created_at, id from class_messages where id = ${beforeId})` : undefined))
      .orderBy(desc(classMessages.createdAt), desc(classMessages.id))
      .limit(PAGE_SIZE + 1),
  ]);

  const page = rows.slice(0, PAGE_SIZE);
  const reports = page.length
    ? await db
        .select({ messageId: classMessageReports.messageId, reporterId: classMessageReports.reporterId, resolvedAt: classMessageReports.resolvedAt })
        .from(classMessageReports)
        .where(inArray(classMessageReports.messageId, page.map((row) => row.id)))
    : [];

  return {
    classroomId,
    className: room.name,
    isTeacher,
    enabled: room.enabled,
    muted: room.mutedAt !== null,
    hasOlder: rows.length > PAGE_SIZE,
    messages: page.reverse().map((row) => {
      const fromTeacher = row.senderId === membership.classroomOwnerId;
      const about = reports.filter((report) => report.messageId === row.id);
      return {
        id: row.id,
        // Teman sekelas cuma melihat nama panggilan; guru melihat nama lengkap untuk moderasi.
        senderName: fromTeacher ? (row.senderName?.trim() || "Guru") : isTeacher ? (row.senderName?.trim() || "Murid") : nicknameOf(row.senderName),
        avatar: avatarOf(row.senderId),
        isMe: row.senderId === userId,
        fromTeacher,
        body: row.deletedAt ? null : row.body,
        createdAt: row.createdAt.toISOString(),
        reportedByMe: about.some((report) => report.reporterId === userId),
        moderation:
          isTeacher && !fromTeacher
            ? { senderId: row.senderId, muted: row.senderMutedAt !== null, openReports: about.filter((report) => !report.resolvedAt).length }
            : null,
      };
    }),
  };
}

export async function sendMessage(userId: string, classroomId: string, input: { id: string; body: string }): Promise<{ id: string }> {
  const membership = await requireClassroomMember(classroomId, userId);
  const body = cleanMessage(input.body);
  if (!body) throw new ServiceError(400, "INVALID_INPUT", "Pesannya masih kosong.");
  if (body.length > MESSAGE_MAX) throw new ServiceError(400, "INVALID_INPUT", `Pesannya kepanjangan. Maksimal ${MESSAGE_MAX} karakter.`);

  if (membership.role !== "owner") {
    const room = await roomState(classroomId, userId);
    if (!room.enabled) throw new ServiceError(403, "FORBIDDEN", "Gurumu lagi menutup chat ini.");
    if (room.mutedAt) throw new ServiceError(403, "FORBIDDEN", "Kamu lagi nggak bisa kirim pesan di kelas ini. Tanya gurumu, ya.");
    if (sharesContact(body)) {
      throw new ServiceError(400, "INVALID_INPUT", "Nomor HP, email, dan link nggak bisa dikirim di sini, biar kamu tetap aman.");
    }
  }

  const [created] = await db
    .insert(classMessages)
    .values({ id: input.id, classroomId, senderId: userId, body })
    .onConflictDoNothing()
    .returning({ id: classMessages.id });
  if (!created) {
    // Kirim ulang dengan ID yang sama: sah hanya bila pesannya memang milik pengirim ini.
    const existing = await findMessage(classroomId, input.id).catch(() => null);
    if (existing?.senderId !== userId) throw new ServiceError(409, "CONFLICT", "Pesannya gagal terkirim. Coba lagi.");
  }
  return { id: input.id };
}

export async function markChatRead(userId: string, classroomId: string): Promise<void> {
  await requireClassroomMember(classroomId, userId);
  await db
    .update(classMemberships)
    .set({ chatReadAt: sql`now()` })
    .where(and(eq(classMemberships.classroomId, classroomId), eq(classMemberships.userId, userId)));
}

/** Isi pesan yang pernah dilaporkan tetap disimpan sebagai bukti; selain itu ikut dikosongkan. */
export async function eraseMessage(messageId: string): Promise<void> {
  await db
    .update(classMessages)
    .set({
      deletedAt: sql`coalesce(${classMessages.deletedAt}, now())`,
      body: sql`case when exists (select 1 from class_message_reports r where r.message_id = ${messageId}) then ${classMessages.body} else '' end`,
    })
    .where(eq(classMessages.id, messageId));
}

export async function deleteMessage(userId: string, classroomId: string, messageId: string): Promise<void> {
  const membership = await requireClassroomMember(classroomId, userId);
  const message = await findMessage(classroomId, messageId);
  const own = message.senderId === userId;
  if (!own && membership.role !== "owner") {
    throw new ServiceError(403, "FORBIDDEN", "Kamu cuma bisa menghapus pesanmu sendiri.");
  }
  await eraseMessage(message.id);
  if (!own) {
    await resolveReports(message.id);
    await audit(userId, "chat.delete", "class_message", message.id, classroomId);
  }
}

export async function reportMessage(userId: string, classroomId: string, messageId: string, reasonCode: ChatReportReason): Promise<void> {
  await requireClassroomMember(classroomId, userId);
  const message = await findMessage(classroomId, messageId);
  if (message.senderId === userId || message.deletedAt) throw new ServiceError(400, "INVALID_INPUT", "Pesan ini nggak bisa dilaporkan.");
  await db.insert(classMessageReports).values({ messageId, reporterId: userId, reasonCode }).onConflictDoNothing();
}

export async function resolveReports(messageId: string): Promise<void> {
  await db
    .update(classMessageReports)
    .set({ resolvedAt: sql`now()` })
    .where(and(eq(classMessageReports.messageId, messageId), isNull(classMessageReports.resolvedAt)));
}

/** Guru menandai laporan soal muridnya sudah ditangani. Laporan soal guru hanya bisa ditutup superadmin. */
export async function dismissReports(userId: string, classroomId: string, messageId: string): Promise<void> {
  await requireClassroomOwner(classroomId, userId);
  const message = await findMessage(classroomId, messageId);
  if (message.senderId === userId) throw missing();
  await resolveReports(message.id);
  await audit(userId, "chat.dismiss_report", "class_message", message.id, classroomId);
}

export async function setChatEnabled(userId: string, classroomId: string, enabled: boolean): Promise<void> {
  await requireClassroomOwner(classroomId, userId);
  await db.update(classrooms).set({ chatEnabled: enabled }).where(eq(classrooms.id, classroomId));
  await audit(userId, enabled ? "chat.open" : "chat.close", "classroom", classroomId, classroomId);
}

export async function setMemberMuted(userId: string, classroomId: string, memberId: string, muted: boolean): Promise<void> {
  await requireClassroomOwner(classroomId, userId);
  const updated = isValidUuid(memberId)
    ? await db
        .update(classMemberships)
        .set({ chatMutedAt: muted ? sql`now()` : null })
        .where(
          and(eq(classMemberships.classroomId, classroomId), eq(classMemberships.userId, memberId), eq(classMemberships.role, "student"))
        )
        .returning({ userId: classMemberships.userId })
    : [];
  if (!updated.length) throw new ServiceError(404, "NOT_FOUND", "Murid tidak ditemukan.");
  await audit(userId, muted ? "chat.mute" : "chat.unmute", "user", memberId, classroomId);
}

export const CHAT_RETENTION_DAYS = 90;
export const DEFAULT_RETENTION_BATCH_SIZE = 500;

export interface ChatRetentionSummary {
  retentionDays: number;
  cutoffIso: string;
  scanned: number;
  deleted: number;
  retainedOpenReports: number;
}

/**
 * Menghapus pesan chat kelas yang melewati masa simpan (bawaan 90 hari) secara bertahap dan idempoten.
 * Pesan dengan laporan belum selesai (resolved_at IS NULL) selalu ditahan sebagai bukti moderasi.
 * Laporan yang sudah selesai ikut terhapus lewat ON DELETE CASCADE pada class_message_reports.
 */
export async function purgeExpiredMessages(options: {
  now?: Date;
  retentionDays?: number;
  batchSize?: number;
} = {}): Promise<ChatRetentionSummary> {
  const rawDays = options.retentionDays;
  const retentionDays =
    typeof rawDays === "number" && Number.isFinite(rawDays)
      ? Math.max(1, Math.min(Math.trunc(rawDays), 3650))
      : CHAT_RETENTION_DAYS;
  const rawBatch = options.batchSize;
  const batchSize =
    typeof rawBatch === "number" && Number.isFinite(rawBatch)
      ? Math.max(1, Math.min(Math.trunc(rawBatch), 5000))
      : DEFAULT_RETENTION_BATCH_SIZE;
  const now = options.now instanceof Date && Number.isFinite(options.now.getTime()) ? options.now : new Date();
  const cutoffIso = new Date(now.getTime() - retentionDays * 86_400_000).toISOString();

  const heldResult = await db.execute<{ n: number }>(sql`
    select count(*)::int as n
    from class_messages m
    where m.created_at < ${cutoffIso}::timestamptz
      and exists (
        select 1
        from class_message_reports r
        where r.message_id = m.id
          and r.resolved_at is null
      )
  `);
  const retainedOpenReports = Number(heldResult.rows[0]?.n ?? 0);

  const deletedResult = await db.execute<{ id: string }>(sql`
    with candidates as (
      select m.id
      from class_messages m
      where m.created_at < ${cutoffIso}::timestamptz
        and not exists (
          select 1
          from class_message_reports r
          where r.message_id = m.id
            and r.resolved_at is null
        )
      order by m.created_at asc, m.id asc
      limit ${batchSize}
    )
    delete from class_messages
    where id in (select id from candidates)
    returning id
  `);
  const deleted = deletedResult.rows.length;

  return {
    retentionDays,
    cutoffIso,
    scanned: deleted + retainedOpenReports,
    deleted,
    retainedOpenReports,
  };
}
