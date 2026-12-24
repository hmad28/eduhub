// lib/adventure/contexts.ts
// Bacaan peta dan ringkasan belajar milik murid. Nol kunci jawaban di seluruh proyeksi.
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import {
  activityItemResults,
  activitySessions,
  adventures,
  adventureVersions,
  classMemberships,
  classPublications,
  classrooms,
  db,
  items,
  learningContexts,
  nodeItems,
  nodeProgress,
  nodes,
  recoveryMissions,
  sourceSnapshots,
  topicEvidence,
  topics,
  type DbTx,
} from "@/lib/db";
import {
  evidenceStatus,
  rankRecoveryCandidates,
  recoveryExplanation,
  summarizeTopic,
  type ItemAttempt,
  type TopicEvidence,
} from "@/lib/progression/evidence";
import { ServiceError } from "@/lib/service-error";
import type {
  AdventureThemeId,
  JourneyMapDTO,
  JourneyMapNodeDTO,
  LearningContextSummaryDTO,
  NodeKind,
  RecoveryRecommendationDTO,
  TopicObservationDTO,
} from "@/types/eduhub";

type Reader = Pick<typeof db, "select"> | Pick<DbTx, "select">;

export async function listLearningContexts(
  userId: string,
  limit = 50
): Promise<LearningContextSummaryDTO[]> {
  const rows = await db
    .select({
      contextId: learningContexts.id,
      adventureId: adventures.id,
      versionId: learningContexts.versionId,
      title: adventures.title,
      sourceTitle: sourceSnapshots.title,
      theme: adventureVersions.theme,
      mode: learningContexts.mode,
      classroomName: classrooms.name,
      completedAt: learningContexts.completedAt,
      totalRequired: sql<number>`(select count(*)::int from ${nodes} n where n.version_id = ${learningContexts.versionId} and n.required)`,
      completedNodes: sql<number>`(select count(*)::int from ${nodeProgress} p join ${nodes} n on n.id = p.node_id where p.context_id = ${learningContexts.id} and n.required and p.first_completed_at is not null)`,
      lastActivityAt: sql<string>`coalesce((select max(p.last_attempt_at) from ${nodeProgress} p where p.context_id = ${learningContexts.id}), ${learningContexts.startedAt})`.as(
        "last_activity_at"
      ),
    })
    .from(learningContexts)
    .innerJoin(adventureVersions, eq(adventureVersions.id, learningContexts.versionId))
    .innerJoin(adventures, eq(adventures.id, adventureVersions.adventureId))
    .leftJoin(sourceSnapshots, eq(sourceSnapshots.id, adventureVersions.sourceSnapshotId))
    .leftJoin(classPublications, eq(classPublications.id, learningContexts.publicationId))
    .leftJoin(classrooms, eq(classrooms.id, classPublications.classroomId))
    .leftJoin(
      classMemberships,
      and(
        eq(classMemberships.classroomId, classrooms.id),
        eq(classMemberships.userId, userId),
        isNull(classMemberships.revokedAt)
      )
    )
    .where(
      and(
        eq(learningContexts.learnerId, userId),
        or(
          and(eq(learningContexts.mode, "personal"), isNull(adventures.archivedAt)),
          and(
            eq(learningContexts.mode, "classroom"),
            isNull(classPublications.archivedAt),
            sql`${classMemberships.userId} is not null`
          )
        )
      )
    )
    .orderBy(desc(sql`last_activity_at`))
    .limit(limit);

  const ids = rows.map((r) => r.contextId);
  const evidence = ids.length
    ? await db.select().from(topicEvidence).where(inArray(topicEvidence.contextId, ids))
    : [];

  return rows.map((row) => ({
    contextId: row.contextId,
    adventureId: row.adventureId,
    versionId: row.versionId,
    title: row.title,
    sourceTitle: row.sourceTitle,
    theme: row.theme as AdventureThemeId,
    mode: row.mode === "classroom" ? "classroom" : "personal",
    classroomName: row.classroomName,
    completedNodes: Number(row.completedNodes),
    totalRequiredNodes: Number(row.totalRequired),
    needsReviewCount: evidence.filter(
      (e) =>
        e.contextId === row.contextId &&
        evidenceStatus(e.observedCount, e.correctEquiv) === "review_recommended"
    ).length,
    completedAt: row.completedAt?.toISOString() ?? null,
  }));
}

/** Semua percobaan soal pada satu konteks; dasar bukti topik yang bisa dibangun ulang. */
export async function loadAttempts(contextId: string, client: Reader = db): Promise<ItemAttempt[]> {
  return client
    .select({
      itemId: activityItemResults.itemId,
      topicId: items.topicId,
      scoreFraction: activityItemResults.scoreFraction,
      submittedAt: activityItemResults.submittedAt,
    })
    .from(activityItemResults)
    .innerJoin(activitySessions, eq(activitySessions.id, activityItemResults.sessionId))
    .innerJoin(items, eq(items.id, activityItemResults.itemId))
    .where(
      and(eq(activitySessions.contextId, contextId), eq(activitySessions.state, "finalized"))
    );
}

/** Soal cadangan terverifikasi yang belum pernah dilihat murid pada konteks ini. */
export async function unseenReserveItems(
  versionId: string,
  contextId: string,
  client: Reader = db
): Promise<{ id: string; topicId: string }[]> {
  return client
    .select({ id: items.id, topicId: items.topicId })
    .from(items)
    .where(
      and(
        eq(items.versionId, versionId),
        eq(items.poolKind, "recovery"),
        eq(items.verificationStatus, "verified"),
        sql`not exists (select 1 from ${recoveryMissions} m where m.context_id = ${contextId}::uuid and m.item_id = ${items.id} and m.state = 'completed')`
      )
    )
    .orderBy(asc(items.id));
}

export async function loadRecommendations(
  contextId: string,
  versionId: string,
  client: Reader = db
): Promise<{ evidence: TopicEvidence[]; recommendations: RecoveryRecommendationDTO[]; topicRows: (typeof topics.$inferSelect)[] }> {
  const topicRows = await client
    .select()
    .from(topics)
    .where(eq(topics.versionId, versionId))
    .orderBy(asc(topics.sortOrder));
  const attempts = await loadAttempts(contextId, client);
  const reserve = await unseenReserveItems(versionId, contextId, client);
  const done = await client
    .select({ topicId: recoveryMissions.topicId, at: activitySessions.submittedAt })
    .from(recoveryMissions)
    .innerJoin(activitySessions, eq(activitySessions.recoveryId, recoveryMissions.id))
    .where(and(eq(recoveryMissions.contextId, contextId), eq(recoveryMissions.state, "completed")));

  const recovered = new Map<string, Date>();
  for (const row of done) {
    if (!row.at) continue;
    const prev = recovered.get(row.topicId);
    if (!prev || prev < row.at) recovered.set(row.topicId, row.at);
  }
  const evidence = topicRows.map((t) => summarizeTopic(t.id, attempts));
  const recommendations = rankRecoveryCandidates(evidence, recovered).map((c) => {
    const topicTitle = topicRows.find((t) => t.id === c.topicId)?.title ?? "topik ini";
    return {
      topicId: c.topicId,
      topicTitle,
      reasonCode: c.reasonCode,
      explanation: recoveryExplanation(c.reasonCode, topicTitle),
      hasAvailableReserve: reserve.some((r) => r.topicId === c.topicId),
    };
  });
  return { evidence, recommendations, topicRows };
}

export async function getJourneyMap(contextId: string): Promise<JourneyMapDTO> {
  const [ctx] = await db
    .select({
      contextId: learningContexts.id,
      versionId: learningContexts.versionId,
      mode: learningContexts.mode,
      completedAt: learningContexts.completedAt,
      adventureId: adventures.id,
      title: adventures.title,
      theme: adventureVersions.theme,
      reviewedAt: adventureVersions.reviewedAt,
      classroomName: classrooms.name,
    })
    .from(learningContexts)
    .innerJoin(adventureVersions, eq(adventureVersions.id, learningContexts.versionId))
    .innerJoin(adventures, eq(adventures.id, adventureVersions.adventureId))
    .leftJoin(classPublications, eq(classPublications.id, learningContexts.publicationId))
    .leftJoin(classrooms, eq(classrooms.id, classPublications.classroomId))
    .where(eq(learningContexts.id, contextId))
    .limit(1);
  if (!ctx) throw new ServiceError(404, "NOT_FOUND", "Petualangan belajar tidak ditemukan.");

  const [nodeRows, progressRows, counts, insight] = await Promise.all([
    db.select().from(nodes).where(eq(nodes.versionId, ctx.versionId)).orderBy(asc(nodes.sortOrder)),
    db.select().from(nodeProgress).where(eq(nodeProgress.contextId, contextId)),
    db
      .select({ nodeId: nodeItems.nodeId, count: sql<number>`count(*)::int` })
      .from(nodeItems)
      .where(eq(nodeItems.versionId, ctx.versionId))
      .groupBy(nodeItems.nodeId),
    loadRecommendations(contextId, ctx.versionId),
  ]);

  const progress = new Map(progressRows.map((p) => [p.nodeId, p]));
  const itemCounts = new Map(counts.map((c) => [c.nodeId, Number(c.count)]));
  const topicKeys = new Map(insight.topicRows.map((t) => [t.id, t.key]));
  const reviewTopics = new Set(
    insight.evidence.filter((e) => e.status === "review_recommended").map((e) => e.topicId)
  );
  const required = nodeRows.filter((n) => n.required);
  const next = required.find((n) => !progress.get(n.id)?.firstCompletedAt) ?? null;

  const mapNodes: JourneyMapNodeDTO[] = nodeRows.map((n) => {
    const p = progress.get(n.id);
    const completed = Boolean(p?.firstCompletedAt);
    return {
      nodeId: n.id,
      topicId: n.topicId,
      topicKey: n.topicId ? (topicKeys.get(n.topicId) ?? null) : null,
      kind: n.kind as NodeKind,
      title: n.title,
      sortOrder: n.sortOrder,
      required: n.required,
      visualState:
        completed && n.kind === "PRACTICE" && n.topicId && reviewTopics.has(n.topicId)
          ? "review_suggested"
          : completed
            ? "completed"
            : n.id === next?.id
              ? "recommended"
              : "available",
      attemptCount: p?.attemptCount ?? 0,
      completedAt: p?.firstCompletedAt?.toISOString() ?? null,
      itemCount: itemCounts.get(n.id) ?? 0,
      lessonBlockCount: Array.isArray(n.lessonBlocks) ? n.lessonBlocks.length : 0,
    };
  });

  const observations: TopicObservationDTO[] = insight.topicRows.map((t, i) => ({
    topicId: t.id,
    topicKey: t.key,
    title: t.title,
    observedCount: insight.evidence[i].observedCount,
    correctEquivalent: insight.evidence[i].correctEquivalent,
    status: insight.evidence[i].status,
  }));

  return {
    contextId: ctx.contextId,
    adventureId: ctx.adventureId,
    versionId: ctx.versionId,
    title: ctx.title,
    theme: ctx.theme as AdventureThemeId,
    mode: ctx.mode === "classroom" ? "classroom" : "personal",
    classroomName: ctx.classroomName,
    aiGenerated: true,
    reviewedByTeacher: ctx.mode === "classroom" && ctx.reviewedAt !== null,
    completedNodes: required.filter((n) => progress.get(n.id)?.firstCompletedAt).length,
    totalRequiredNodes: required.length,
    completedAt: ctx.completedAt?.toISOString() ?? null,
    topics: observations,
    nodes: mapNodes,
    recommendedNodeId: next?.id ?? null,
    recoveryRecommendations: insight.recommendations,
  };
}
