// lib/adventure/draft.ts
// Draft milik pembuat: baca lengkap, edit dengan nomor revisi, aktifkan, dan hapus.
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import {
  adventures,
  adventureVersions,
  classPublications,
  db,
  items,
  learningContexts,
  nodeItems,
  nodes,
  sourceSnapshots,
  topicEdges,
  topics,
  withTransaction,
} from "@/lib/db";
import { isValidUuid } from "@/lib/authz";
import { ServiceError } from "@/lib/service-error";
import type {
  ActivateAdventureResponseDTO,
  AdventureDraftDTO,
  AdventureThemeId,
  AdventureVersionState,
  DraftItemDTO,
  EducationLevel,
  LessonBlockDTO,
  MaterialSegment,
  NodeKind,
  PatchAdventureDraftRequestDTO,
  TeacherAdventureDTO,
} from "@/types/eduhub";
import { canonicalHash, contentItemSchema, itemProblem, toPayloads, type ContentItem } from "./schema";

const notFound = () => new ServiceError(404, "NOT_FOUND", "Petualangan tidak ditemukan.");

const optionList = z.array(z.object({ id: z.string().max(8), text: z.string().max(240) }).strict()).max(5);
const editBase = { id: z.uuid(), prompt: z.string().max(500), explanation: z.string().max(600) };

export const patchDraftSchema: z.ZodType<PatchAdventureDraftRequestDTO> = z
  .object({
    versionId: z.uuid(),
    expectedRevision: z.number().int().min(1),
    title: z.string().trim().min(3).max(90).optional(),
    theme: z.enum(["indigo", "emerald", "amber", "sky", "rose"]).optional(),
    topics: z
      .array(
        z
          .object({
            id: z.uuid(),
            title: z.string().trim().min(3).max(80),
            objective: z.string().trim().min(5).max(240),
          })
          .strict()
      )
      .max(5)
      .optional(),
    items: z
      .array(
        z.discriminatedUnion("kind", [
          z.object({ kind: z.literal("mcq"), ...editBase, options: optionList, correctOptionId: z.string().max(8) }).strict(),
          z.object({ kind: z.literal("true_false"), ...editBase, correct: z.boolean() }).strict(),
          z
            .object({
              kind: z.literal("matching"),
              ...editBase,
              left: optionList,
              right: optionList,
              pairs: z.array(z.object({ leftId: z.string().max(8), rightId: z.string().max(8) }).strict()).max(5),
            })
            .strict(),
        ])
      )
      .max(60)
      .optional(),
  })
  .strict();

async function findVersion(userId: string, adventureId: string, versionId?: string) {
  const valid = isValidUuid(adventureId) && (!versionId || isValidUuid(versionId));
  const [row] = valid
    ? await db
        .select({ version: adventureVersions, title: adventures.title, source: sourceSnapshots })
        .from(adventureVersions)
        .innerJoin(adventures, eq(adventures.id, adventureVersions.adventureId))
        .innerJoin(sourceSnapshots, eq(sourceSnapshots.id, adventureVersions.sourceSnapshotId))
        .where(
          and(
            eq(adventures.id, adventureId),
            eq(adventures.ownerId, userId),
            isNull(adventures.archivedAt),
            versionId ? eq(adventureVersions.id, versionId) : undefined
          )
        )
        .orderBy(desc(adventureVersions.versionNo))
        .limit(1)
    : [];
  if (!row) throw notFound();
  return row;
}

type ItemRow = typeof items.$inferSelect;

function toContentItem(row: ItemRow): ContentItem {
  return contentItemSchema.parse({
    kind: row.kind,
    explanation: row.explanation,
    sourceRefs: row.sourceRefs,
    ...(row.publicPayload as object),
    ...(row.answerPayload as object),
  });
}

function toDraftItem(row: ItemRow): DraftItemDTO {
  return {
    id: row.id,
    topicId: row.topicId,
    verificationStatus: row.verificationStatus,
    difficulty: row.difficulty,
    poolKind: row.poolKind,
    ...toContentItem(row),
  } as DraftItemDTO;
}

export async function getDraft(
  userId: string,
  adventureId: string,
  versionId?: string
): Promise<AdventureDraftDTO> {
  const { version, title, source } = await findVersion(userId, adventureId, versionId);
  const [topicRows, edgeRows, nodeRows, itemRows, linkRows] = await Promise.all([
    db.select().from(topics).where(eq(topics.versionId, version.id)).orderBy(asc(topics.sortOrder)),
    db.select().from(topicEdges).where(eq(topicEdges.versionId, version.id)),
    db.select().from(nodes).where(eq(nodes.versionId, version.id)).orderBy(asc(nodes.sortOrder)),
    db.select().from(items).where(eq(items.versionId, version.id)).orderBy(asc(items.poolKind), asc(items.id)),
    db.select().from(nodeItems).where(eq(nodeItems.versionId, version.id)).orderBy(asc(nodeItems.sortOrder)),
  ]);
  const topicKey = new Map(topicRows.map((t) => [t.id, t.key]));

  return {
    adventureId,
    versionId: version.id,
    versionNo: version.versionNo,
    revisionNo: version.revisionNo,
    state: version.state as AdventureVersionState,
    title,
    language: version.language === "en" ? "en" : "id",
    educationLevel: version.educationLevel as EducationLevel,
    grade: version.grade,
    theme: version.theme as AdventureThemeId,
    sourceKind: source.kind === "topic" ? "topic" : "material",
    sourceTitle: source.title,
    sourceTruncated: source.truncated,
    sourceTotalChars: source.totalChars,
    sourceUsedChars: source.usedChars,
    sourceSegments: source.segments as MaterialSegment[],
    aiGenerated: true,
    reviewedAt: version.reviewedAt?.toISOString() ?? null,
    reviewedRevision: version.reviewedRevision,
    topics: topicRows.map((t) => ({
      id: t.id,
      key: t.key,
      title: t.title,
      objective: t.objective,
      prerequisiteKeys: edgeRows
        .filter((e) => e.topicId === t.id)
        .flatMap((e) => topicKey.get(e.prerequisiteTopicId) ?? []),
      sourceRefs: t.sourceRefs as string[],
      sortOrder: t.sortOrder,
    })),
    nodes: nodeRows.map((n) => ({
      id: n.id,
      topicId: n.topicId,
      kind: n.kind as NodeKind,
      title: n.title,
      sortOrder: n.sortOrder,
      lessonBlocks: n.lessonBlocks as LessonBlockDTO[],
      required: n.required,
      itemIds: linkRows.filter((l) => l.nodeId === n.id).map((l) => l.itemId),
    })),
    items: itemRows.map(toDraftItem),
    invalidItemCount: itemRows.filter((i) => i.verificationStatus !== "verified").length,
  };
}

export async function patchDraft(
  userId: string,
  adventureId: string,
  input: PatchAdventureDraftRequestDTO
): Promise<{ revisionNo: number; invalidItemCount: number }> {
  await findVersion(userId, adventureId, input.versionId);
  return withTransaction(async (tx) => {
    const [version] = await tx
      .select()
      .from(adventureVersions)
      .where(eq(adventureVersions.id, input.versionId))
      .for("update");
    if (version.state !== "READY" && version.state !== "DRAFT") {
      throw new ServiceError(409, "CONFLICT", "Petualangan yang sudah dipakai tidak bisa diubah lagi.");
    }
    if (version.revisionNo !== input.expectedRevision) {
      throw new ServiceError(409, "CONFLICT", "Ada perubahan lain yang lebih baru. Muat ulang dulu, ya.");
    }
    if (input.title) {
      await tx
        .update(adventures)
        .set({ title: input.title, updatedAt: new Date() })
        .where(eq(adventures.id, adventureId));
    }
    for (const topic of input.topics ?? []) {
      await tx
        .update(topics)
        .set({ title: topic.title, objective: topic.objective })
        .where(and(eq(topics.id, topic.id), eq(topics.versionId, version.id)));
    }
    for (const edit of input.items ?? []) {
      const { id, ...fields } = edit;
      const [row] = await tx
        .select()
        .from(items)
        .where(and(eq(items.id, id), eq(items.versionId, version.id)));
      if (!row) throw new ServiceError(404, "NOT_FOUND", "Soal tidak ditemukan.");
      const parsed = contentItemSchema.safeParse({ ...fields, sourceRefs: row.sourceRefs });
      const problem = parsed.success ? itemProblem(parsed.data) : "Isi soal atau penjelasannya belum lengkap.";
      if (!parsed.success || problem) {
        throw new ServiceError(422, "UNPROCESSABLE_CONTENT", problem ?? "Soal belum lengkap.");
      }
      const canonical = canonicalHash(parsed.data);
      const [twin] = await tx
        .select({ id: items.id })
        .from(items)
        .where(
          and(eq(items.versionId, version.id), eq(items.canonicalHash, canonical), sql`${items.id} <> ${id}::uuid`)
        );
      if (twin) throw new ServiceError(422, "UNPROCESSABLE_CONTENT", "Soal yang sama sudah ada.");
      await tx
        .update(items)
        .set({
          kind: parsed.data.kind,
          ...toPayloads(parsed.data),
          explanation: parsed.data.explanation,
          canonicalHash: canonical,
          verificationStatus: "verified",
        })
        .where(eq(items.id, id));
    }
    const revisionNo = version.revisionNo + 1;
    await tx
      .update(adventureVersions)
      .set({
        revisionNo,
        reviewedAt: null,
        reviewedBy: null,
        reviewedRevision: null,
        ...(input.theme ? { theme: input.theme } : {}),
      })
      .where(eq(adventureVersions.id, version.id));
    const [invalid] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(items)
      .where(and(eq(items.versionId, version.id), sql`${items.verificationStatus} <> 'verified'`));
    return { revisionNo, invalidItemCount: Number(invalid.count) };
  });
}

export async function activateAdventure(
  userId: string,
  adventureId: string,
  input: { versionId: string; expectedRevision: number }
): Promise<ActivateAdventureResponseDTO> {
  await findVersion(userId, adventureId, input.versionId);
  return withTransaction(async (tx) => {
    const [version] = await tx
      .select()
      .from(adventureVersions)
      .where(eq(adventureVersions.id, input.versionId))
      .for("update");
    if (version.revisionNo !== input.expectedRevision) {
      throw new ServiceError(409, "CONFLICT", "Isinya baru saja berubah. Muat ulang dulu, ya.");
    }
    if (version.state === "READY") {
      await tx.update(adventureVersions).set({ state: "ACTIVE" }).where(eq(adventureVersions.id, version.id));
    } else if (version.state !== "ACTIVE") {
      throw new ServiceError(409, "CONFLICT", "Petualangan ini tidak bisa dimulai sebagai belajar pribadi.");
    }
    await tx
      .insert(learningContexts)
      .values({ learnerId: userId, versionId: version.id, mode: "personal" })
      .onConflictDoNothing();
    const [context] = await tx
      .select({ id: learningContexts.id })
      .from(learningContexts)
      .where(
        and(
          eq(learningContexts.learnerId, userId),
          eq(learningContexts.versionId, version.id),
          isNull(learningContexts.publicationId)
        )
      );
    return { contextId: context.id, adventureId, versionId: version.id };
  });
}

/** Petualangan pribadi dihapus tuntas; yang pernah dibagikan ke kelas hanya diarsipkan. */
export async function deleteAdventure(
  userId: string,
  adventureId: string
): Promise<{ outcome: "deleted" | "archived" }> {
  const { source } = await findVersion(userId, adventureId);
  return withTransaction(async (tx) => {
    const versionIds = sql`(select id from adventure_versions where adventure_id = ${adventureId}::uuid)`;
    const [published] = await tx
      .select({ id: classPublications.id })
      .from(classPublications)
      .where(sql`${classPublications.versionId} in ${versionIds}`)
      .limit(1);
    if (published) {
      await tx.update(adventures).set({ archivedAt: new Date() }).where(eq(adventures.id, adventureId));
      return { outcome: "archived" };
    }
    // Urutan mengikuti foreign key RESTRICT: data belajar, lalu isi, lalu petualangannya.
    await tx.delete(learningContexts).where(sql`${learningContexts.versionId} in ${versionIds}`);
    await tx.delete(nodeItems).where(sql`${nodeItems.versionId} in ${versionIds}`);
    await tx.delete(items).where(sql`${items.versionId} in ${versionIds}`);
    await tx.delete(nodes).where(sql`${nodes.versionId} in ${versionIds}`);
    await tx.delete(adventures).where(eq(adventures.id, adventureId));
    await tx.delete(sourceSnapshots).where(eq(sourceSnapshots.id, source.id));
    return { outcome: "deleted" };
  });
}

export async function listOwnedAdventures(userId: string): Promise<TeacherAdventureDTO[]> {
  const rows = await db
    .select({
      adventureId: adventures.id,
      versionId: adventureVersions.id,
      title: adventures.title,
      theme: adventureVersions.theme,
      state: adventureVersions.state,
      revisionNo: adventureVersions.revisionNo,
      reviewedRevision: adventureVersions.reviewedRevision,
      topicCount: sql<number>`(select count(*)::int from topics t where t.version_id = ${adventureVersions.id})`,
      updatedAt: adventures.updatedAt,
    })
    .from(adventures)
    .innerJoin(adventureVersions, eq(adventureVersions.adventureId, adventures.id))
    .where(and(eq(adventures.ownerId, userId), isNull(adventures.archivedAt)))
    .orderBy(desc(adventures.updatedAt))
    .limit(50);
  return rows.map((r) => ({
    ...r,
    theme: r.theme as AdventureThemeId,
    state: r.state as AdventureVersionState,
    topicCount: Number(r.topicCount),
    updatedAt: r.updatedAt.toISOString(),
  }));
}
