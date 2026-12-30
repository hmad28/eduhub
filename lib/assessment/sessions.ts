// lib/assessment/sessions.ts
// Sesi main: mulai, cek satu soal, dan kumpulkan. Skor, XP, dan bukti dihitung di sini saja.
import { and, asc, eq, sql } from "drizzle-orm";
import {
  activityItemResults,
  activitySessions,
  adventures,
  adventureVersions,
  db,
  items,
  learningContexts,
  nodeItems,
  nodeProgress,
  nodes,
  recoveryMissions,
  topicEvidence,
  topics,
  withTransaction,
  type DbTx,
} from "@/lib/db";
import { isValidUuid, requireLearningContextAccess } from "@/lib/authz";
import { loadAttempts, loadRecommendations, unseenReserveItems } from "@/lib/adventure/contexts";
import { awardXp, localDayOf, recordLearningDay, XP_AMOUNTS } from "@/lib/progression/award";
import { rankRecoveryCandidates, summarizeTopic } from "@/lib/progression/evidence";
import { buildXpEventKey } from "@/lib/progression/rewards";
import { ServiceError } from "@/lib/service-error";
import type {
  ActivityFeedbackItem,
  ActivityResultDTO,
  ActivitySessionDTO,
  AdventureThemeId,
  LessonBlockDTO,
  NodeKind,
  SubmittedAnswerDTO,
} from "@/types/eduhub";
import { describeCorrectAnswer, gradeAnswer, toPublicItem, type StoredItem } from "./grading";

type Reader = Pick<typeof db, "select"> | Pick<DbTx, "select">;
type SessionRow = typeof activitySessions.$inferSelect;
type ItemRow = StoredItem & { explanation: string; sourceRefs: unknown };

const itemColumns = {
  id: items.id,
  topicId: items.topicId,
  kind: items.kind,
  publicPayload: items.publicPayload,
  answerPayload: items.answerPayload,
  explanation: items.explanation,
  sourceRefs: items.sourceRefs,
};

const notFound = () => new ServiceError(404, "NOT_FOUND", "Aktivitas tidak ditemukan.");

async function loadTarget(session: SessionRow, client: Reader) {
  const contextQuery = client
    .select({
      title: adventures.title,
      theme: adventureVersions.theme,
      versionId: learningContexts.versionId,
    })
    .from(learningContexts)
    .innerJoin(adventureVersions, eq(adventureVersions.id, learningContexts.versionId))
    .innerJoin(adventures, eq(adventures.id, adventureVersions.adventureId))
    .where(eq(learningContexts.id, session.contextId))
    .limit(1);

  if (session.nodeId) {
    const [[ctx], [node], rows] = await Promise.all([
      contextQuery,
      client.select().from(nodes).where(eq(nodes.id, session.nodeId)).limit(1),
      client
        .select(itemColumns)
        .from(nodeItems)
        .innerJoin(items, eq(items.id, nodeItems.itemId))
        .where(eq(nodeItems.nodeId, session.nodeId))
        .orderBy(asc(nodeItems.sortOrder)),
    ]);
    if (!ctx || !node) throw notFound();
    return {
      ...ctx,
      kind: node.kind as NodeKind,
      nodeTitle: node.title,
      lessonBlocks: node.lessonBlocks as LessonBlockDTO[],
      items: rows as ItemRow[],
      topicId: node.topicId,
    };
  }

  const [[ctx], [mission]] = await Promise.all([
    contextQuery,
    client
      .select({ ...itemColumns, missionTopicId: recoveryMissions.topicId, title: topics.title })
      .from(recoveryMissions)
      .innerJoin(topics, eq(topics.id, recoveryMissions.topicId))
      .innerJoin(items, eq(items.id, recoveryMissions.itemId))
      .where(eq(recoveryMissions.id, session.recoveryId ?? ""))
      .limit(1),
  ]);
  if (!ctx || !mission) throw notFound();
  const { missionTopicId, title, ...item } = mission;
  return {
    ...ctx,
    kind: "RECOVERY" as NodeKind,
    nodeTitle: `Misi pemulihan: ${title}`,
    lessonBlocks: [] as LessonBlockDTO[],
    items: [item] as ItemRow[],
    topicId: missionTopicId,
  };
}

function toFeedback(item: ItemRow, scoreFraction: number): ActivityFeedbackItem {
  return {
    itemId: item.id,
    correct: scoreFraction === 1,
    scoreFraction,
    explanation: item.explanation,
    sourceRefs: Array.isArray(item.sourceRefs) ? item.sourceRefs.map(String) : [],
    correctAnswerDisplay: describeCorrectAnswer(item),
  };
}

export async function startSession(
  userId: string,
  contextId: string,
  input: { nodeId?: string; recoveryId?: string; requestId: string }
): Promise<string> {
  const context = await requireLearningContextAccess(contextId, userId);

  return withTransaction(async (tx) => {
    const [sameKey] = await tx
      .select()
      .from(activitySessions)
      .where(
        and(
          eq(activitySessions.contextId, contextId),
          eq(activitySessions.requestKey, input.requestId)
        )
      )
      .limit(1);
    if (sameKey) {
      const sameTarget =
        sameKey.nodeId === (input.nodeId ?? null) &&
        sameKey.recoveryId === (input.recoveryId ?? null);
      if (!sameTarget) {
        throw new ServiceError(409, "CONFLICT", "Permintaan ini sudah dipakai untuk aktivitas lain.");
      }
      return sameKey.id;
    }

    if (input.nodeId) {
      const [node] = await tx
        .select({ id: nodes.id })
        .from(nodes)
        .where(and(eq(nodes.id, input.nodeId), eq(nodes.versionId, context.versionId)))
        .limit(1);
      if (!node) throw notFound();
    } else {
      const [mission] = await tx
        .select({ id: recoveryMissions.id })
        .from(recoveryMissions)
        .where(
          and(
            eq(recoveryMissions.id, input.recoveryId ?? ""),
            eq(recoveryMissions.contextId, contextId)
          )
        )
        .limit(1);
      if (!mission) throw notFound();
    }

    // Sesi yang belum selesai dilanjutkan, jadi keluar di tengah jalan tidak menghapus jawaban.
    const [open] = await tx
      .select({ id: activitySessions.id })
      .from(activitySessions)
      .where(
        and(
          eq(activitySessions.contextId, contextId),
          eq(activitySessions.state, "open"),
          input.nodeId
            ? eq(activitySessions.nodeId, input.nodeId)
            : eq(activitySessions.recoveryId, input.recoveryId ?? "")
        )
      )
      .limit(1);
    if (open) return open.id;

    const [created] = await tx
      .insert(activitySessions)
      .values({
        contextId,
        nodeId: input.nodeId ?? null,
        recoveryId: input.recoveryId ?? null,
        requestKey: input.requestId,
      })
      .returning({ id: activitySessions.id });
    return created.id;
  });
}

async function findSession(sessionId: string): Promise<SessionRow> {
  if (!isValidUuid(sessionId)) throw notFound();
  const [session] = await db
    .select()
    .from(activitySessions)
    .where(eq(activitySessions.id, sessionId))
    .limit(1);
  if (!session) throw notFound();
  return session;
}

async function requireSessionAccess(session: SessionRow, userId: string): Promise<void> {
  // Anggota yang sudah mulai boleh menyelesaikan sesi walau penugasannya diarsipkan (Q10).
  await requireLearningContextAccess(session.contextId, userId, { allowArchivedPublication: true });
}

const storedScores = (sessionId: string) =>
  db
    .select({ itemId: activityItemResults.itemId, scoreFraction: activityItemResults.scoreFraction })
    .from(activityItemResults)
    .where(eq(activityItemResults.sessionId, sessionId));

export async function getSession(sessionId: string, userId: string): Promise<ActivitySessionDTO> {
  const session = await findSession(sessionId);
  // Dibaca bersamaan dengan pemeriksaan akses; bila aksesnya ditolak, seluruhnya gagal.
  const [, target, results] = await Promise.all([
    requireSessionAccess(session, userId),
    loadTarget(session, db),
    storedScores(sessionId),
  ]);
  const byItem = new Map(results.map((r) => [r.itemId, r.scoreFraction]));
  const checked = target.items
    .filter((i) => byItem.has(i.id))
    .map((i) => toFeedback(i, byItem.get(i.id) ?? 0));

  return {
    sessionId: session.id,
    contextId: session.contextId,
    adventureTitle: target.title,
    theme: target.theme as AdventureThemeId,
    kind: target.kind,
    title: target.nodeTitle,
    state: session.state === "finalized" ? "finalized" : "open",
    instantFeedback: target.kind !== "CHALLENGE",
    lessonBlocks: target.lessonBlocks,
    items: target.items.map(toPublicItem),
    checked,
    result:
      session.state === "finalized" ? await storedResult(session, target.items, checked, db) : null,
  };
}

async function storedResult(
  session: SessionRow,
  itemRows: ItemRow[],
  feedback: ActivityFeedbackItem[],
  client: Reader
): Promise<ActivityResultDTO> {
  const saved = (session.answerPayload ?? {}) as { xpAwarded?: number; adventureCompleted?: boolean };
  const [ctx] = await client
    .select({ versionId: learningContexts.versionId })
    .from(learningContexts)
    .where(eq(learningContexts.id, session.contextId));
  const { recommendations } = await loadRecommendations(session.contextId, ctx.versionId, client);
  const topicIds = new Set(itemRows.map((i) => i.topicId));
  return {
    scoreNum: session.scoreNum ?? 0,
    scoreDen: session.scoreDen ?? 0,
    xpAwarded: saved.xpAwarded ?? 0,
    adventureCompleted: saved.adventureCompleted ?? false,
    feedback,
    recommendation:
      recommendations.find((r) => topicIds.has(r.topicId) && r.hasAvailableReserve) ?? null,
  };
}

/** Umpan balik satu soal latihan. Jawaban pertama terkunci, jadi tidak bisa ditebak berulang. */
export async function checkAnswer(
  sessionId: string,
  userId: string,
  answer: SubmittedAnswerDTO
): Promise<ActivityFeedbackItem> {
  const session = await findSession(sessionId);
  const [, target, stored] = await Promise.all([
    requireSessionAccess(session, userId),
    loadTarget(session, db),
    storedScores(sessionId),
  ]);
  if (target.kind === "CHALLENGE") {
    throw new ServiceError(409, "CONFLICT", "Jawaban tantangan dibahas sesudah dikumpulkan.");
  }
  const item = target.items.find((i) => i.id === answer.itemId);
  if (!item) throw new ServiceError(400, "INVALID_INPUT", "Soal ini bukan bagian dari aktivitas.");
  const existing = stored.find((row) => row.itemId === item.id);
  if (existing) return toFeedback(item, existing.scoreFraction);

  const graded = gradeAnswer(item, answer);
  // Satu pernyataan: mengunci sesi yang masih terbuka, lalu menyimpan jawaban pertama saja.
  const saved = await db.execute(sql`
    with open_session as (
      select id from activity_sessions where id = ${sessionId}::uuid and state = 'open' for update
    )
    insert into activity_item_results (session_id, item_id, submitted_answer, score_fraction)
    select id, ${item.id}::uuid, ${JSON.stringify(graded.submitted)}::jsonb, ${graded.scoreFraction}::real from open_session
    on conflict (session_id, item_id) do nothing
    returning item_id`);
  if (saved.rows.length > 0) return toFeedback(item, graded.scoreFraction);

  // Kalah cepat dari permintaan lain: pakai jawaban yang sudah tersimpan, atau sesinya sudah ditutup.
  const first = (await storedScores(sessionId)).find((row) => row.itemId === item.id);
  if (!first) throw new ServiceError(409, "CONFLICT", "Aktivitas ini sudah dikumpulkan.");
  return toFeedback(item, first.scoreFraction);
}

export async function submitSession(
  sessionId: string,
  userId: string,
  answers: SubmittedAnswerDTO[]
): Promise<ActivityResultDTO> {
  await requireSessionAccess(await findSession(sessionId), userId);

  return withTransaction(async (tx) => {
    const [session] = await tx
      .select()
      .from(activitySessions)
      .where(eq(activitySessions.id, sessionId))
      .for("update");
    const target = await loadTarget(session, tx);
    const stored = await tx
      .select()
      .from(activityItemResults)
      .where(eq(activityItemResults.sessionId, sessionId));
    const scores = new Map(stored.map((r) => [r.itemId, r.scoreFraction]));

    if (session.state === "finalized") {
      const feedback = target.items.map((i) => toFeedback(i, scores.get(i.id) ?? 0));
      return storedResult(session, target.items, feedback, tx);
    }

    const byItem = new Map(answers.map((a) => [a.itemId, a]));
    if (
      byItem.size !== answers.length ||
      answers.some((a) => !target.items.some((i) => i.id === a.itemId))
    ) {
      throw new ServiceError(400, "INVALID_INPUT", "Daftar jawaban tidak cocok dengan aktivitas ini.");
    }

    const now = new Date();
    for (const item of target.items) {
      if (scores.has(item.id)) continue;
      const answer = byItem.get(item.id);
      if (!answer) {
        throw new ServiceError(400, "INVALID_INPUT", "Masih ada soal yang belum dijawab.");
      }
      const graded = gradeAnswer(item, answer);
      scores.set(item.id, graded.scoreFraction);
      await tx.insert(activityItemResults).values({
        sessionId,
        itemId: item.id,
        submittedAnswer: graded.submitted,
        scoreFraction: graded.scoreFraction,
        submittedAt: now,
      });
    }

    const scoreDen = target.items.length;
    const scoreNum = target.items.filter((i) => scores.get(i.id) === 1).length;
    await tx
      .update(activitySessions)
      .set({ state: "finalized", submittedAt: now, scoreNum, scoreDen })
      .where(eq(activitySessions.id, sessionId));

    const localDay = await localDayOf(tx, userId, now);
    await recordLearningDay(tx, userId, localDay, now);

    // Bukti topik dibangun ulang dari hasil yang tersimpan, bukan ditambah dari klien.
    const attempts = await loadAttempts(session.contextId, tx);
    const touched = [...new Set(target.items.map((i) => i.topicId))];
    for (const topicId of touched) {
      const summary = summarizeTopic(topicId, attempts);
      const values = {
        observedCount: summary.observedCount,
        correctEquiv: summary.correctEquivalent,
        updatedAt: now,
      };
      await tx
        .insert(topicEvidence)
        .values({ contextId: session.contextId, topicId, ...values })
        .onConflictDoUpdate({ target: [topicEvidence.contextId, topicEvidence.topicId], set: values });
    }

    const base = { userId, contextId: session.contextId, localDay };
    let xpAwarded = 0;
    let adventureCompleted = false;
    if (session.nodeId) {
      await tx
        .insert(nodeProgress)
        .values({
          contextId: session.contextId,
          nodeId: session.nodeId,
          firstCompletedAt: now,
          lastAttemptAt: now,
          attemptCount: 1,
        })
        .onConflictDoUpdate({
          target: [nodeProgress.contextId, nodeProgress.nodeId],
          set: {
            firstCompletedAt: sql`coalesce(${nodeProgress.firstCompletedAt}, excluded.first_completed_at)`,
            lastAttemptAt: now,
            attemptCount: sql`${nodeProgress.attemptCount} + 1`,
          },
        });
      const kind = target.kind === "RECOVERY" ? "PRACTICE" : target.kind;
      xpAwarded += await awardXp(tx, {
        ...base,
        eventKey: buildXpEventKey({
          userId,
          contextId: session.contextId,
          nodeId: session.nodeId,
          rewardType: "first_completion",
        }),
        amount: XP_AMOUNTS[kind],
      });
      const [remaining] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(nodes)
        .where(
          and(
            eq(nodes.versionId, target.versionId),
            eq(nodes.required, true),
            sql`not exists (select 1 from ${nodeProgress} p where p.node_id = ${nodes.id} and p.context_id = ${session.contextId}::uuid and p.first_completed_at is not null)`
          )
        );
      if (Number(remaining.count) === 0) {
        const done = await tx
          .update(learningContexts)
          .set({ completedAt: now })
          .where(
            and(
              eq(learningContexts.id, session.contextId),
              sql`${learningContexts.completedAt} is null`
            )
          )
          .returning({ id: learningContexts.id });
        adventureCompleted = done.length > 0;
        if (adventureCompleted) {
          xpAwarded += await awardXp(tx, {
            ...base,
            eventKey: buildXpEventKey({
              userId,
              contextId: session.contextId,
              rewardType: "world_completion",
            }),
            amount: XP_AMOUNTS.WORLD,
          });
        }
      }
    } else if (session.recoveryId) {
      await tx
        .update(recoveryMissions)
        .set({ state: "completed" })
        .where(eq(recoveryMissions.id, session.recoveryId));
      xpAwarded += await awardXp(tx, {
        ...base,
        eventKey: buildXpEventKey({
          userId,
          contextId: session.contextId,
          recommendationCycleId: `${target.topicId}:${localDay}`,
          rewardType: "recovery",
        }),
        amount: XP_AMOUNTS.RECOVERY,
      });
    }

    const answerPayload = { xpAwarded, adventureCompleted };
    await tx
      .update(activitySessions)
      .set({ answerPayload })
      .where(eq(activitySessions.id, sessionId));

    const feedback = target.items.map((i) => toFeedback(i, scores.get(i.id) ?? 0));
    return storedResult(
      { ...session, state: "finalized", scoreNum, scoreDen, answerPayload },
      target.items,
      feedback,
      tx
    );
  });
}

/** Menyiapkan satu misi pemulihan dari soal cadangan terverifikasi. Tidak pernah memanggil AI. */
export async function startRecovery(
  userId: string,
  contextId: string,
  topicId: string
): Promise<{ recoveryId: string }> {
  const context = await requireLearningContextAccess(contextId, userId);
  return withTransaction(async (tx) => {
    // Kunci konteks supaya klik ganda tidak membuat dua misi.
    await tx
      .select({ id: learningContexts.id })
      .from(learningContexts)
      .where(eq(learningContexts.id, contextId))
      .for("update");
    const [active] = await tx
      .select({ id: recoveryMissions.id })
      .from(recoveryMissions)
      .where(
        and(
          eq(recoveryMissions.contextId, contextId),
          eq(recoveryMissions.topicId, topicId),
          eq(recoveryMissions.state, "started")
        )
      )
      .limit(1);
    if (active) return { recoveryId: active.id };

    const reserve = await unseenReserveItems(context.versionId, contextId, tx);
    const next = reserve.find((r) => r.topicId === topicId);
    if (!next) {
      throw new ServiceError(
        404,
        "NOT_FOUND",
        "Soal cadangan topik ini sudah habis. Baca lagi pelajarannya, ya."
      );
    }
    const summary = summarizeTopic(topicId, await loadAttempts(contextId, tx));
    const [{ cycles }] = await tx
      .select({ cycles: sql<number>`count(*)::int` })
      .from(recoveryMissions)
      .where(and(eq(recoveryMissions.contextId, contextId), eq(recoveryMissions.topicId, topicId)));
    const [mission] = await tx
      .insert(recoveryMissions)
      .values({
        contextId,
        topicId,
        itemId: next.id,
        reasonCode: rankRecoveryCandidates([summary])[0]?.reasonCode ?? "incorrect_response",
        state: "started",
        cycleNo: Number(cycles) + 1,
      })
      .returning({ id: recoveryMissions.id });
    return { recoveryId: mission.id };
  });
}
