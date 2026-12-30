// lib/jobs/runner.ts
// Runner job generate: satu tahap per panggilan, lease di database, AI selalu di luar transaksi.
import { randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import {
  adventures,
  adventureVersions,
  generationJobs,
  items,
  nodeItems,
  nodes,
  sourceSnapshots,
  topicEdges,
  topics,
  db,
  withTransaction,
  type DbTx,
} from "@/lib/db";
import {
  buildOutline,
  buildTopicContent,
  ContentError,
  verifyContent,
  type TopicContent,
} from "@/lib/ai/adventure-pipeline";
import type { AdventureBrief, SourceSegment } from "@/lib/ai/adventure-prompts";
import { getAiGenerator, type AiGenerator } from "@/lib/ai/provider";
import { canonicalHash, toPayloads, type ContentItem, type Outline } from "@/lib/adventure/schema";
import { refundEnergy } from "@/lib/energy";
import { getJobRunnerConfig } from "@/lib/feature-flags";
import type {
  AdventureThemeId,
  GenerationJobStage,
  GenerationJobState,
  JobRunnerBatchSummaryDTO,
} from "@/types/eduhub";

export interface JobIntermediate {
  brief: AdventureBrief;
  theme: AdventureThemeId;
  title: string | null;
  outline?: Outline;
  contents?: TopicContent[];
  /** Isinya dari topik siap pakai, jadi tidak ada energi yang terpakai. */
  readyTopic?: boolean;
}

type JobRow = typeof generationJobs.$inferSelect;
type Outcome = "advanced" | "completed" | "failed" | "cancelled" | "skipped";

const ACTIVE_STATES: GenerationJobState[] = ["queued", "running", "validating"];

async function claimJob(jobId: string | null, leaseSec: number): Promise<JobRow | null> {
  return withTransaction(async (tx) => {
    const [job] = await tx
      .select()
      .from(generationJobs)
      .where(
        and(
          jobId ? eq(generationJobs.id, jobId) : undefined,
          inArray(generationJobs.state, ACTIVE_STATES),
          sql`${generationJobs.nextRunAt} <= now()`,
          sql`(${generationJobs.leaseUntil} is null or ${generationJobs.leaseUntil} < now())`
        )
      )
      .orderBy(generationJobs.nextRunAt)
      .limit(1)
      .for("update", { skipLocked: true });
    if (!job) return null;
    const [claimed] = await tx
      .update(generationJobs)
      .set({
        // Percobaan dihitung sejak diklaim, jadi proses yang mati di tengah jalan ikut terhitung.
        attempts: job.attempts + 1,
        leaseToken: randomUUID(),
        leaseUntil: sql`now() + make_interval(secs => ${leaseSec})`,
        state: job.state === "queued" ? "running" : job.state,
        updatedAt: new Date(),
      })
      .where(eq(generationJobs.id, job.id))
      .returning();
    return claimed;
  });
}

/** Simpan hasil tahap hanya bila lease ini masih berlaku dan job belum dibatalkan. */
async function commit(
  job: JobRow,
  patch: Partial<typeof generationJobs.$inferInsert>,
  client: typeof db | DbTx = db
): Promise<boolean> {
  // Kedua klien punya API update yang sama; union-nya saja yang tidak bisa dipanggil TypeScript.
  const rows = await (client as typeof db)
    .update(generationJobs)
    .set({ ...patch, leaseToken: null, leaseUntil: null, updatedAt: new Date() })
    .where(
      and(
        eq(generationJobs.id, job.id),
        eq(generationJobs.leaseToken, job.leaseToken ?? ""),
        eq(generationJobs.stage, job.stage),
        inArray(generationJobs.state, ACTIVE_STATES)
      )
    )
    .returning({ id: generationJobs.id });
  return rows.length > 0;
}

/** Catat hasil sementara tanpa melepas lease. Gagal mencatat tidak menggagalkan tahapnya. */
async function saveProgress(job: JobRow, intermediate: JobIntermediate): Promise<void> {
  await db
    .update(generationJobs)
    .set({ intermediate, updatedAt: new Date() })
    .where(and(eq(generationJobs.id, job.id), eq(generationJobs.leaseToken, job.leaseToken ?? ""), inArray(generationJobs.state, ACTIVE_STATES)))
    .catch(() => {});
}

/** Energinya balik cuma kalau job ini benar-benar berpindah ke gagal, bukan karena sudah dibatalkan. */
async function fail(job: JobRow, errorCode: string): Promise<void> {
  const paid = !(job.intermediate as JobIntermediate | null)?.readyTopic;
  if ((await commit(job, { state: "failed", errorCode })) && paid) await refundEnergy(job.actorId);
}

async function persistAdventure(job: JobRow, data: JobIntermediate): Promise<boolean> {
  const { outline, contents, brief } = data;
  if (!outline || !contents) throw new ContentError("INVALID_OUTPUT", "Data tahap sebelumnya hilang.");

  return withTransaction(async (tx) => {
    const [locked] = await tx
      .select({ leaseToken: generationJobs.leaseToken, state: generationJobs.state })
      .from(generationJobs)
      .where(eq(generationJobs.id, job.id))
      .for("update");
    if (!locked || locked.leaseToken !== job.leaseToken || !ACTIVE_STATES.includes(locked.state as GenerationJobState)) {
      return false;
    }
    const [adventure] = await tx
      .insert(adventures)
      .values({ ownerId: job.actorId, title: data.title ?? outline.title })
      .returning({ id: adventures.id });
    const [version] = await tx
      .insert(adventureVersions)
      .values({
        adventureId: adventure.id,
        versionNo: 1,
        sourceSnapshotId: job.sourceSnapshotId,
        state: "READY",
        language: brief.language,
        educationLevel: brief.educationLevel,
        grade: brief.grade,
        theme: data.theme,
      })
      .returning({ id: adventureVersions.id });
    const versionId = version.id;

    const topicRows = await tx
      .insert(topics)
      .values(
        outline.topics.map((t, i) => ({
          versionId,
          key: t.key,
          title: t.title,
          objective: t.objective,
          sourceRefs: t.sourceRefs,
          sortOrder: i,
        }))
      )
      .returning({ id: topics.id, key: topics.key });
    const topicId = (key: string) => {
      const found = topicRows.find((t) => t.key === key);
      if (!found) throw new ContentError("INVALID_OUTPUT", "Topik tidak ditemukan.");
      return found.id;
    };
    const edges = outline.topics.flatMap((t) =>
      t.prerequisites.map((p) => ({ versionId, prerequisiteTopicId: topicId(p), topicId: topicId(t.key) }))
    );
    if (edges.length > 0) await tx.insert(topicEdges).values(edges);

    const saveItems = async (list: ContentItem[], key: string, poolKind: string) => {
      if (list.length === 0) return [];
      return tx
        .insert(items)
        .values(
          list.map((item) => ({
            versionId,
            topicId: topicId(key),
            kind: item.kind,
            ...toPayloads(item),
            explanation: item.explanation,
            sourceRefs: item.sourceRefs,
            canonicalHash: canonicalHash(item),
            verificationStatus: "verified",
            difficulty: brief.difficulty,
            poolKind,
          }))
        )
        .returning({ id: items.id });
    };
    const saveNode = async (
      node: { topicId: string | null; kind: string; title: string; sortOrder: number; lessonBlocks?: unknown },
      itemIds: string[]
    ) => {
      const [row] = await tx.insert(nodes).values({ versionId, ...node }).returning({ id: nodes.id });
      if (itemIds.length > 0) {
        await tx
          .insert(nodeItems)
          .values(itemIds.map((itemId, i) => ({ versionId, nodeId: row.id, itemId, sortOrder: i })));
      }
    };

    const challengeIds: string[] = [];
    let sortOrder = 0;
    for (const topic of outline.topics) {
      const content = contents.find((c) => c.key === topic.key);
      if (!content) throw new ContentError("INVALID_OUTPUT", "Isi topik belum lengkap.");
      const practice = await saveItems(content.practice, topic.key, "practice");
      const challenge = await saveItems(content.challenge, topic.key, "challenge");
      await saveItems(content.recovery, topic.key, "recovery");
      challengeIds.push(...challenge.map((c) => c.id));
      await saveNode(
        { topicId: topicId(topic.key), kind: "LESSON", title: topic.title, sortOrder: sortOrder++, lessonBlocks: content.lesson },
        []
      );
      await saveNode(
        { topicId: topicId(topic.key), kind: "PRACTICE", title: topic.title, sortOrder: sortOrder++ },
        practice.map((p) => p.id)
      );
    }
    await saveNode({ topicId: null, kind: "CHALLENGE", title: "Tantangan akhir", sortOrder }, challengeIds);

    return commit(
      job,
      {
        state: "ready",
        attempts: 0,
        adventureId: adventure.id,
        resultVersionId: versionId,
        intermediate: null,
        errorCode: null,
      },
      tx
    );
  });
}

async function runStage(job: JobRow, generate: AiGenerator): Promise<Outcome> {
  const data = job.intermediate as JobIntermediate;
  const [snapshot] = await db
    .select({ segments: sourceSnapshots.segments })
    .from(sourceSnapshots)
    .where(eq(sourceSnapshots.id, job.sourceSnapshotId));
  const segments = (snapshot?.segments ?? []) as SourceSegment[];
  const next = async (
    stage: GenerationJobStage,
    intermediate: JobIntermediate,
    state: GenerationJobState = "running"
  ): Promise<Outcome> =>
    (await commit(job, { stage, state, intermediate, attempts: 0, nextRunAt: new Date(), errorCode: null }))
      ? "advanced"
      : "cancelled";

  switch (job.stage as GenerationJobStage) {
    case "prepare":
      if (data.brief.sourceKind === "material" && segments.length === 0) {
        throw new ContentError("SOURCE_TOO_THIN", "Materi kosong.");
      }
      return next("outline", data);
    case "outline":
      return next("content", { ...data, outline: await buildOutline(generate, data.brief, segments), contents: [] });
    case "content": {
      const contents = data.contents ?? [];
      const outline = data.outline;
      if (!outline) throw new ContentError("INVALID_OUTPUT", "Kerangka hilang.");
      const waiting = outline.topics.filter((t) => !contents.some((c) => c.key === t.key));
      if (waiting.length === 0) return next("verify", data, "validating");
      const seen = new Set(
        contents.flatMap((c) => [...c.practice, ...c.challenge, ...c.recovery]).map(canonicalHash)
      );
      // Semua pos ditulis bersamaan. Yang sudah jadi langsung dicatat, jadi muncul di layar tunggu satu per satu.
      const written: TopicContent[] = [];
      let saving = Promise.resolve();
      const results = await Promise.allSettled(
        waiting.map(async (topic) => {
          written.push(await buildTopicContent(generate, data.brief, outline, topic.key, segments, seen));
          const soFar = { ...data, contents: [...contents, ...written] };
          saving = saving.then(() => saveProgress(job, soFar));
          await saving;
        })
      );
      for (const result of results) {
        if (result.status === "rejected") console.error(`Generation job ${job.id} topic:`, (result.reason as Error).message);
      }
      // Pos yang gagal dicoba lagi di putaran berikutnya tanpa mengulang yang sudah jadi.
      if (written.length === 0) throw (results.find((result) => result.status === "rejected") as PromiseRejectedResult).reason;
      const order = outline.topics.map((t) => t.key);
      const merged = { ...data, contents: [...contents, ...written].sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key)) };
      const finished = merged.contents.length === outline.topics.length;
      return finished ? next("verify", merged, "validating") : next("content", merged);
    }
    case "verify":
      return next(
        "persist",
        { ...data, contents: await verifyContent(generate, data.brief, data.contents ?? [], segments) },
        "validating"
      );
    case "persist":
      return (await persistAdventure(job, data)) ? "completed" : "cancelled";
  }
}

const BACKOFF_SEC = [4, 15, 45, 90];

async function advanceJobDetailed(
  jobId: string | null,
  generate: AiGenerator = getAiGenerator()
): Promise<{ claimed: boolean; outcome: Outcome }> {
  const config = getJobRunnerConfig();
  const job = await claimJob(jobId, config.leaseDurationSec);
  if (!job) return { claimed: false, outcome: "skipped" };
  if (job.attempts > config.maxAttempts) {
    await fail(job, job.errorCode ?? "TIMEOUT");
    return { claimed: true, outcome: "failed" };
  }
  try {
    return { claimed: true, outcome: await runStage(job, generate) };
  } catch (error) {
    const code = error instanceof ContentError ? error.code : "PROVIDER_UNAVAILABLE";
    console.error(`Generation job ${job.id} stage ${job.stage}:`, code, (error as Error).message);
    const final = code === "SOURCE_TOO_THIN" || job.attempts >= config.maxAttempts;
    if (final) {
      await fail(job, code);
      return { claimed: true, outcome: "failed" };
    }
    // Soal yang gagal diperiksa dibuat ulang; memeriksa isi yang sama lagi tidak akan membantu.
    const restart = job.stage === "verify" && code === "INVALID_OUTPUT";
    const data = job.intermediate as JobIntermediate;
    const wait = BACKOFF_SEC[Math.min(job.attempts - 1, BACKOFF_SEC.length - 1)];
    await commit(job, {
      errorCode: code,
      nextRunAt: new Date(Date.now() + wait * 1000),
      ...(restart ? { stage: "content", state: "running", intermediate: { ...data, contents: [] } } : {}),
    });
    return { claimed: true, outcome: "skipped" };
  }
}

/** Memajukan satu job sebanyak satu tahap. `jobId` null berarti ambil yang paling lama menunggu. */
export async function advanceJob(
  jobId: string | null,
  generate: AiGenerator = getAiGenerator()
): Promise<Outcome> {
  return (await advanceJobDetailed(jobId, generate)).outcome;
}

export async function runJobBatch(
  batchSize: number,
  generate: AiGenerator = getAiGenerator()
): Promise<JobRunnerBatchSummaryDTO> {
  const summary: JobRunnerBatchSummaryDTO = {
    claimed: 0,
    advanced: 0,
    completed: 0,
    failed: 0,
    cancelled: 0,
    skipped: 0,
  };
  for (let i = 0; i < batchSize; i++) {
    const { claimed, outcome } = await advanceJobDetailed(null, generate);
    if (!claimed) {
      summary.skipped += 1;
      break;
    }
    summary.claimed += 1;
    summary[outcome] += 1;
  }
  return summary;
}
