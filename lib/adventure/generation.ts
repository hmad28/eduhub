// lib/adventure/generation.ts
// Permintaan generate: snapshot sumber, idempotensi, dan status job milik pembuatnya.
import { createHash } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, generationJobs, materials, sourceSnapshots, withTransaction } from "@/lib/db";
import { isValidUuid } from "@/lib/authz";
import { PROMPT_VERSION } from "@/lib/ai/adventure-prompts";
import { MAX_MATERIAL_CHARS } from "@/lib/exam/material";
import type { JobIntermediate } from "@/lib/jobs/runner";
import { ServiceError } from "@/lib/service-error";
import type {
  GenerateAdventureAcceptedDTO,
  GenerateAdventureRequestDTO,
  GenerationJobStage,
  GenerationJobState,
  GenerationJobStatusDTO,
} from "@/types/eduhub";
import { relabel } from "@/lib/ai/adventure-pipeline";
import { findReadyTopic } from "./ready-topics";
import { segmentText } from "./schema";

export const generateRequestSchema: z.ZodType<GenerateAdventureRequestDTO> = z
  .object({
    source: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("material"), materialId: z.uuid() }).strict(),
      z.object({ kind: z.literal("topic"), topic: z.string().trim().min(3).max(200) }).strict(),
    ]),
    title: z.string().trim().min(3).max(90).optional(),
    educationLevel: z.enum(["SD", "SMP", "SMA", "UMUM"]),
    grade: z.number().int().min(1).max(12).nullish(),
    language: z.enum(["id", "en"]),
    difficulty: z.enum(["beginner", "intermediate"]),
    theme: z.enum(["indigo", "emerald", "amber", "sky", "rose"]),
    topicCount: z.union([z.literal(3), z.literal(4), z.literal(5)]).optional(),
    requestId: z.string().trim().min(8).max(100),
  })
  .strict();

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const ACTIVE: GenerationJobState[] = ["queued", "running", "validating"];

const ERROR_MESSAGES: Record<string, string> = {
  SOURCE_TOO_THIN: "Isi materinya belum cukup buat dijadikan pelajaran. Coba materi atau topik lain.",
  INVALID_OUTPUT: "Hasilnya belum layak dipakai. Coba bikin lagi.",
  PROVIDER_UNAVAILABLE: "Layanan AI sedang sibuk. Coba lagi beberapa menit lagi.",
  TIMEOUT: "Prosesnya terlalu lama. Coba bikin lagi.",
};

/** Permintaan yang sama persis mengembalikan job lama; isi berbeda pada kunci sama ditolak. */
export async function findExistingJob(userId: string, input: GenerateAdventureRequestDTO) {
  const inputHash = sha256(JSON.stringify([PROMPT_VERSION, { ...input, requestId: "" }]));
  const [existing] = await db
    .select()
    .from(generationJobs)
    .where(and(eq(generationJobs.actorId, userId), eq(generationJobs.requestKey, input.requestId)));
  if (existing && existing.inputHash !== inputHash) {
    throw new ServiceError(409, "CONFLICT", "Permintaan ini sudah dipakai untuk isi yang berbeda.");
  }
  return { inputHash, existing };
}

export async function assertNoActiveJob(userId: string): Promise<void> {
  const [active] = await db
    .select({ id: generationJobs.id })
    .from(generationJobs)
    .where(and(eq(generationJobs.actorId, userId), inArray(generationJobs.state, ACTIVE)))
    .limit(1);
  if (active) {
    throw new ServiceError(409, "CONFLICT", "Masih ada petualangan yang sedang dibuat. Tunggu sebentar, ya.");
  }
}

export async function createGenerationJob(
  userId: string,
  input: GenerateAdventureRequestDTO,
  inputHash: string
): Promise<GenerateAdventureAcceptedDTO> {
  let sourceText = "";
  let sourceTitle: string;
  let materialId: string | null = null;
  let storageKey: string | null = null;

  if (input.source.kind === "material") {
    const [material] = await db
      .select()
      .from(materials)
      .where(and(eq(materials.id, input.source.materialId), eq(materials.userId, userId)));
    if (!material) throw new ServiceError(404, "NOT_FOUND", "Materi tidak ditemukan.");
    sourceText = material.textContent;
    sourceTitle = material.fileName;
    materialId = material.id;
    storageKey = material.storageKey;
  } else {
    sourceTitle = input.source.topic;
  }

  const used = sourceText.slice(0, MAX_MATERIAL_CHARS);
  const segments = segmentText(used);
  const intermediate: JobIntermediate = {
    brief: {
      educationLevel: input.educationLevel,
      grade: input.grade ?? null,
      language: input.language,
      difficulty: input.difficulty,
      topicCount: input.topicCount ?? 4,
      sourceKind: input.source.kind,
      sourceTitle,
    },
    theme: input.theme,
    title: input.title ?? null,
  };

  // Topik siap pakai melewati tahap AI dan langsung disimpan.
  const readyTopic = findReadyTopic(input);
  if (readyTopic) {
    intermediate.readyTopic = true;
    intermediate.outline = readyTopic.outline;
    intermediate.contents = readyTopic.contents.map((content) => ({
      ...content,
      practice: content.practice.map(relabel),
      challenge: content.challenge.map(relabel),
      recovery: content.recovery.map(relabel),
    }));
  }
  const stage: GenerationJobStage = readyTopic ? "persist" : "prepare";

  return withTransaction(async (tx) => {
    const [snapshot] = await tx
      .insert(sourceSnapshots)
      .values({
        ownerId: userId,
        materialId,
        storageKey,
        kind: input.source.kind,
        title: sourceTitle,
        text: used || null,
        segments,
        totalChars: sourceText.length,
        usedChars: used.length,
        truncated: used.length < sourceText.length,
        hash: sha256(used || sourceTitle),
      })
      .returning({ id: sourceSnapshots.id });
    const [job] = await tx
      .insert(generationJobs)
      .values({
        actorId: userId,
        sourceSnapshotId: snapshot.id,
        requestKey: input.requestId,
        inputHash,
        intermediate,
        stage,
      })
      .returning({ id: generationJobs.id });
    return {
      jobId: job.id,
      state: "queued",
      stage,
      sourceTruncated: used.length < sourceText.length,
      sourceTotalChars: sourceText.length,
      sourceUsedChars: used.length,
    };
  });
}

async function requireOwnJob(userId: string, jobId: string) {
  const [job] = isValidUuid(jobId)
    ? await db
        .select()
        .from(generationJobs)
        .where(and(eq(generationJobs.id, jobId), eq(generationJobs.actorId, userId)))
    : [];
  if (!job) throw new ServiceError(404, "NOT_FOUND", "Proses pembuatan tidak ditemukan.");
  return job;
}

export async function getJobStatus(userId: string, jobId: string): Promise<GenerationJobStatusDTO> {
  const job = await requireOwnJob(userId, jobId);
  const failed = job.state === "failed";
  const progress = job.intermediate as JobIntermediate | null;
  return {
    jobId: job.id,
    state: job.state as GenerationJobState,
    stage: job.stage as GenerationJobStage,
    attempts: job.attempts,
    resultAdventureId: job.adventureId,
    resultVersionId: job.resultVersionId,
    errorCode: failed ? job.errorCode : null,
    errorMessage: failed ? (ERROR_MESSAGES[job.errorCode ?? ""] ?? ERROR_MESSAGES.INVALID_OUTPUT) : null,
    topics:
      progress?.outline?.topics.map((topic) => ({
        title: topic.title,
        written: progress.contents?.some((content) => content.key === topic.key) ?? false,
      })) ?? [],
    topicCount: progress?.outline?.topics.length ?? progress?.brief.topicCount ?? 0,
    updatedAt: job.updatedAt.toISOString(),
  };
}

export async function cancelJob(userId: string, jobId: string): Promise<GenerationJobStatusDTO> {
  await requireOwnJob(userId, jobId);
  await db
    .update(generationJobs)
    .set({ state: "cancelled", intermediate: null, leaseToken: null, leaseUntil: null, updatedAt: new Date() })
    .where(and(eq(generationJobs.id, jobId), inArray(generationJobs.state, ACTIVE)));
  return getJobStatus(userId, jobId);
}

/** Lanjut dari tahap yang gagal bila datanya masih ada. */
export async function retryJob(userId: string, jobId: string): Promise<GenerationJobStatusDTO> {
  const job = await requireOwnJob(userId, jobId);
  if (job.state !== "failed" || job.errorCode === "SOURCE_TOO_THIN" || !job.intermediate) {
    throw new ServiceError(409, "CONFLICT", "Proses ini tidak bisa diulang. Bikin yang baru, ya.");
  }
  await db
    .update(generationJobs)
    .set({ state: "queued", attempts: 0, errorCode: null, nextRunAt: new Date(), updatedAt: new Date() })
    .where(and(eq(generationJobs.id, jobId), eq(generationJobs.state, "failed")));
  return getJobStatus(userId, jobId);
}
