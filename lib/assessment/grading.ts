// lib/assessment/grading.ts
// Penilaian mini-game murni (tanpa I/O). Kunci jawaban hanya pernah dibaca di server.
import { z } from "zod";
import type { PublicActivityItem, SubmittedAnswerDTO } from "../../types/eduhub.ts";
import { ServiceError } from "../service-error.ts";

const optionSchema = z.object({ id: z.string().min(1), text: z.string().min(1) });
const pairSchema = z.object({ leftId: z.string().min(1), rightId: z.string().min(1) }).strict();

const mcqPublic = z.object({ prompt: z.string(), options: z.array(optionSchema).min(2) });
const mcqAnswer = z.object({ correctOptionId: z.string() });
const tfPublic = z.object({ prompt: z.string() });
const tfAnswer = z.object({ correct: z.boolean() });
const matchPublic = z.object({
  prompt: z.string(),
  left: z.array(optionSchema).min(2),
  right: z.array(optionSchema).min(2),
});
const matchAnswer = z.object({ pairs: z.array(pairSchema).min(2) });

export const submittedAnswerSchema: z.ZodType<SubmittedAnswerDTO> = z.union([
  z.object({ itemId: z.uuid(), optionId: z.string().min(1).max(40) }).strict(),
  z.object({ itemId: z.uuid(), value: z.boolean() }).strict(),
  z.object({ itemId: z.uuid(), pairs: z.array(pairSchema).min(1).max(8) }).strict(),
]);

export interface StoredItem {
  id: string;
  topicId: string;
  kind: string;
  publicPayload: unknown;
  answerPayload: unknown;
}

/** Proyeksi allowlist: hanya field publik yang pernah keluar ke murid. */
export function toPublicItem(item: StoredItem): PublicActivityItem {
  const base = { id: item.id, topicId: item.topicId };
  if (item.kind === "mcq") {
    const { prompt, options } = mcqPublic.parse(item.publicPayload);
    return { ...base, kind: "mcq", prompt, options };
  }
  if (item.kind === "matching") {
    const { prompt, left, right } = matchPublic.parse(item.publicPayload);
    // Urutan kanan digeser tetap per soal supaya posisi tidak membocorkan pasangan.
    const seed = [...item.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    const shift = 1 + (seed % (right.length - 1));
    return {
      ...base,
      kind: "matching",
      prompt,
      left,
      right: [...right.slice(shift), ...right.slice(0, shift)],
    };
  }
  return { ...base, kind: "true_false", prompt: tfPublic.parse(item.publicPayload).prompt };
}

export interface GradedAnswer {
  scoreFraction: number;
  submitted: Omit<SubmittedAnswerDTO, "itemId">;
}

const mismatch = () =>
  new ServiceError(400, "INVALID_INPUT", "Bentuk jawaban tidak cocok dengan soalnya.");

export function gradeAnswer(item: StoredItem, answer: SubmittedAnswerDTO): GradedAnswer {
  if (item.kind === "mcq") {
    if (!("optionId" in answer)) throw mismatch();
    const { options } = mcqPublic.parse(item.publicPayload);
    if (!options.some((o) => o.id === answer.optionId)) throw mismatch();
    const { correctOptionId } = mcqAnswer.parse(item.answerPayload);
    return {
      scoreFraction: answer.optionId === correctOptionId ? 1 : 0,
      submitted: { optionId: answer.optionId },
    };
  }
  if (item.kind === "true_false") {
    if (!("value" in answer)) throw mismatch();
    const { correct } = tfAnswer.parse(item.answerPayload);
    return { scoreFraction: answer.value === correct ? 1 : 0, submitted: { value: answer.value } };
  }
  if (!("pairs" in answer)) throw mismatch();
  const { left, right } = matchPublic.parse(item.publicPayload);
  const { pairs } = matchAnswer.parse(item.answerPayload);
  const leftIds = new Set(answer.pairs.map((p) => p.leftId));
  const rightIds = new Set(answer.pairs.map((p) => p.rightId));
  const complete =
    answer.pairs.length === left.length &&
    leftIds.size === left.length &&
    rightIds.size === left.length &&
    left.every((l) => leftIds.has(l.id)) &&
    [...rightIds].every((id) => right.some((r) => r.id === id));
  if (!complete) throw mismatch();
  const key = new Map(pairs.map((p) => [p.leftId, p.rightId]));
  const correct = answer.pairs.filter((p) => key.get(p.leftId) === p.rightId).length;
  return { scoreFraction: correct / left.length, submitted: { pairs: answer.pairs } };
}

/** Jawaban benar dalam kalimat, hanya dipakai sesudah soal dijawab. */
export function describeCorrectAnswer(item: StoredItem): string {
  if (item.kind === "mcq") {
    const { options } = mcqPublic.parse(item.publicPayload);
    const { correctOptionId } = mcqAnswer.parse(item.answerPayload);
    return options.find((o) => o.id === correctOptionId)?.text ?? "";
  }
  if (item.kind === "true_false") {
    return tfAnswer.parse(item.answerPayload).correct ? "Benar" : "Salah";
  }
  const { left, right } = matchPublic.parse(item.publicPayload);
  return matchAnswer
    .parse(item.answerPayload)
    .pairs.map((p) => {
      const l = left.find((x) => x.id === p.leftId)?.text ?? "";
      const r = right.find((x) => x.id === p.rightId)?.text ?? "";
      return `${l}: ${r}`;
    })
    .join("; ");
}
