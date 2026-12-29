// lib/adventure/schema.ts
// Skema ketat untuk keluaran AI dan editor draft, plus pemeriksaan struktur (docs/07). Tanpa I/O.
import { createHash } from "node:crypto";
import { z } from "zod";

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const key = z.string().trim().regex(/^[a-z0-9-]{1,40}$/);
const refs = z.array(z.string().trim().max(12)).max(8);

export const outlineSchema = z
  .object({
    title: text(3, 90),
    topics: z
      .array(
        z
          .object({
            key,
            title: text(3, 80),
            objective: text(5, 240),
            prerequisites: z.array(key).max(2),
            sourceRefs: refs,
          })
          .strict()
      )
      .min(3)
      .max(5),
  })
  .strict();
export type Outline = z.infer<typeof outlineSchema>;

const itemBase = {
  prompt: text(8, 500),
  explanation: text(8, 600),
  sourceRefs: refs,
};
const option = z.object({ id: z.string().trim().min(1).max(8), text: text(1, 240) }).strict();
const pair = z.object({ leftId: z.string().max(8), rightId: z.string().max(8) }).strict();

const mcq = z
  .object({ kind: z.literal("mcq"), ...itemBase, options: z.array(option).min(3).max(5), correctOptionId: z.string().max(8) })
  .strict();
const trueFalse = z.object({ kind: z.literal("true_false"), ...itemBase, correct: z.boolean() }).strict();
const matching = z
  .object({
    kind: z.literal("matching"),
    ...itemBase,
    left: z.array(option).min(3).max(5),
    right: z.array(option).min(3).max(5),
    pairs: z.array(pair).min(3).max(5),
  })
  .strict();

export const contentItemSchema = z.discriminatedUnion("kind", [mcq, trueFalse, matching]);
export type ContentItem = z.infer<typeof contentItemSchema>;

export const topicContentSchema = z
  .object({
    lesson: z
      .array(
        z
          .object({ kind: z.enum(["paragraph", "example", "callout"]), text: text(10, 700), sourceRefs: refs })
          .strict()
      )
      .min(2)
      .max(6),
    practice: z.array(z.unknown()).min(1).max(5),
    practiceMatching: z.unknown().optional(),
    challenge: z.array(z.unknown()).min(1).max(4),
    recovery: z.array(z.unknown()).max(4),
  })
  .strict();

const normalize = (value: string) =>
  value.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const unique = (values: string[]) => new Set(values).size === values.length;

/** Alasan soal tidak layak, atau null bila strukturnya sah. */
export function itemProblem(item: ContentItem): string | null {
  if (item.kind === "true_false") return null;
  if (item.kind === "mcq") {
    if (!unique(item.options.map((o) => o.id))) return "Kode pilihan ganda berulang.";
    if (!unique(item.options.map((o) => o.text.toLowerCase().replace(/\s+/g, " ")))) {
      return "Ada pilihan jawaban yang sama.";
    }
    return item.options.some((o) => o.id === item.correctOptionId) ? null : "Kunci jawaban belum dipilih.";
  }
  const left = item.left.map((o) => o.id);
  const right = item.right.map((o) => o.id);
  if (!unique(left) || !unique(right) || left.length !== right.length) return "Jumlah pasangan tidak seimbang.";
  if (!unique(item.left.map((o) => normalize(o.text))) || !unique(item.right.map((o) => normalize(o.text)))) {
    return "Ada pasangan yang isinya sama.";
  }
  const usedLeft = item.pairs.map((p) => p.leftId);
  const usedRight = item.pairs.map((p) => p.rightId);
  const oneToOne =
    item.pairs.length === left.length &&
    unique(usedLeft) &&
    unique(usedRight) &&
    usedLeft.every((id) => left.includes(id)) &&
    usedRight.every((id) => right.includes(id));
  return oneToOne ? null : "Setiap pasangan harus tepat satu lawan satu.";
}

export function canonicalHash(item: ContentItem): string {
  return createHash("sha256").update(`${item.kind}|${normalize(item.prompt)}`).digest("hex");
}

/** Buang soal rusak dan kembar daripada meloloskannya. */
export function cleanItems(raw: unknown[], seen: Set<string>): ContentItem[] {
  const kept: ContentItem[] = [];
  for (const candidate of raw) {
    const parsed = contentItemSchema.safeParse(candidate);
    if (!parsed.success || itemProblem(parsed.data)) continue;
    const hash = canonicalHash(parsed.data);
    if (seen.has(hash)) continue;
    seen.add(hash);
    kept.push(parsed.data);
  }
  return kept;
}

/** Urutan prasyarat dulu. Melempar error bila ada siklus atau kunci yang tidak dikenal. */
export function sortTopics(outline: Outline): Outline["topics"] {
  const byKey = new Map(outline.topics.map((t) => [t.key, t]));
  if (byKey.size !== outline.topics.length) throw new Error("Kunci topik berulang.");
  const sorted: Outline["topics"] = [];
  const state = new Map<string, "visiting" | "done">();
  const visit = (topicKey: string) => {
    const topic = byKey.get(topicKey);
    if (!topic) throw new Error("Prasyarat topik tidak dikenal.");
    if (state.get(topicKey) === "done") return;
    if (state.get(topicKey) === "visiting") throw new Error("Prasyarat topik berputar.");
    state.set(topicKey, "visiting");
    topic.prerequisites.forEach(visit);
    state.set(topicKey, "done");
    sorted.push(topic);
  };
  outline.topics.forEach((t) => visit(t.key));
  return sorted;
}

/** Referensi yang tidak ada di sumber dibuang, bukan dikarang. */
export function keepKnownRefs(sourceRefs: string[], known: Set<string>): string[] {
  return [...new Set(sourceRefs.map((r) => r.replace(/[[\]]/g, "")))].filter((r) => known.has(r));
}

export function toPayloads(item: ContentItem): { publicPayload: unknown; answerPayload: unknown } {
  if (item.kind === "mcq") {
    return {
      publicPayload: { prompt: item.prompt, options: item.options },
      answerPayload: { correctOptionId: item.correctOptionId },
    };
  }
  if (item.kind === "true_false") {
    return { publicPayload: { prompt: item.prompt }, answerPayload: { correct: item.correct } };
  }
  return {
    publicPayload: { prompt: item.prompt, left: item.left, right: item.right },
    answerPayload: { pairs: item.pairs },
  };
}

const SEGMENT_TARGET = 900;

/** Pecah teks materi jadi potongan bernomor supaya penjelasan bisa menunjuk sumbernya. */
export function segmentText(textContent: string) {
  const segments: { id: string; label: string; text: string; charStart: number; charEnd: number }[] = [];
  let start = 0;
  while (start < textContent.length) {
    let end = Math.min(textContent.length, start + SEGMENT_TARGET);
    if (end < textContent.length) {
      const window = textContent.slice(start, end);
      const cut = Math.max(window.lastIndexOf("\n"), window.lastIndexOf(". ") + 1);
      if (cut > SEGMENT_TARGET / 2) end = start + cut;
    }
    const chunk = textContent.slice(start, end).trim();
    if (chunk) {
      const n = segments.length + 1;
      segments.push({ id: `S${n}`, label: `Bagian ${n}`, text: chunk, charStart: start, charEnd: end });
    }
    start = end;
  }
  return segments;
}
