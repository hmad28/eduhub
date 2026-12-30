// lib/ai/adventure-pipeline.ts
// Tahap AI satu per satu, tanpa akses database. Dipanggil di luar transaksi oleh runner job.
import { randomInt } from "node:crypto";
import {
  cleanItems,
  keepKnownRefs,
  outlineSchema,
  sortTopics,
  topicContentSchema,
  type ContentItem,
  type Outline,
} from "@/lib/adventure/schema";
import type { LessonBlockDTO } from "@/types/eduhub";
import {
  answerMatches,
  contentRequest,
  outlineRequest,
  verifyRequest,
  type AdventureBrief,
  type SourceSegment,
} from "./adventure-prompts";
import type { AiGenerator } from "./provider";

export interface TopicContent {
  key: string;
  lesson: LessonBlockDTO[];
  practice: ContentItem[];
  challenge: ContentItem[];
  recovery: ContentItem[];
}

export class ContentError extends Error {
  readonly code: "SOURCE_TOO_THIN" | "INVALID_OUTPUT";
  constructor(code: ContentError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

const ITEM_FIELDS: Record<string, string[]> = {
  mcq: ["options", "correctOptionId"],
  true_false: ["correct"],
  matching: ["left", "right", "pairs"],
};

/** Skema Gemini memakai satu bentuk untuk semua jenis soal; ambil field yang relevan saja. */
function pickItem(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null) return raw;
  const source = raw as Record<string, unknown>;
  const fields = ITEM_FIELDS[String(source.kind)] ?? [];
  return Object.fromEntries(
    ["kind", "prompt", "explanation", "sourceRefs", ...fields].map((f) => [f, source[f]])
  );
}

function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Acak urutan dan beri ID baru, supaya posisi maupun ID tidak membocorkan jawaban. */
export function relabel(item: ContentItem): ContentItem {
  if (item.kind === "true_false") return item;
  if (item.kind === "mcq") {
    const mixed = shuffle(item.options);
    const id = (i: number) => "abcde"[i];
    return {
      ...item,
      options: mixed.map((o, i) => ({ id: id(i), text: o.text })),
      correctOptionId: id(mixed.findIndex((o) => o.id === item.correctOptionId)),
    };
  }
  const right = shuffle(item.right);
  const newRight = new Map(right.map((o, i) => [o.id, `r${i + 1}`]));
  const newLeft = new Map(item.left.map((o, i) => [o.id, `l${i + 1}`]));
  return {
    ...item,
    left: item.left.map((o) => ({ id: newLeft.get(o.id) ?? o.id, text: o.text })),
    right: right.map((o) => ({ id: newRight.get(o.id) ?? o.id, text: o.text })),
    pairs: item.pairs.map((p) => ({
      leftId: newLeft.get(p.leftId) ?? p.leftId,
      rightId: newRight.get(p.rightId) ?? p.rightId,
    })),
  };
}

export async function buildOutline(
  generate: AiGenerator,
  brief: AdventureBrief,
  segments: SourceSegment[]
): Promise<Outline> {
  const raw = await generate(outlineRequest(brief, segments));
  const topicsRaw = (raw as { topics?: unknown[] } | null)?.topics;
  if (Array.isArray(topicsRaw) && topicsRaw.length === 0) {
    throw new ContentError("SOURCE_TOO_THIN", "Sumber tidak cukup untuk dibuat pelajaran.");
  }
  const parsed = outlineSchema.safeParse(raw);
  if (!parsed.success) throw new ContentError("INVALID_OUTPUT", "Kerangka tidak sesuai skema.");
  const known = new Set(segments.map((s) => s.id));
  try {
    const topics = sortTopics(parsed.data).map((t) => ({
      ...t,
      sourceRefs: keepKnownRefs(t.sourceRefs, known),
    }));
    return { title: parsed.data.title, topics };
  } catch {
    throw new ContentError("INVALID_OUTPUT", "Urutan topik tidak sah.");
  }
}

export async function buildTopicContent(
  generate: AiGenerator,
  brief: AdventureBrief,
  outline: Outline,
  topicKey: string,
  segments: SourceSegment[],
  seen: Set<string>
): Promise<TopicContent> {
  const topic = outline.topics.find((t) => t.key === topicKey);
  if (!topic) throw new ContentError("INVALID_OUTPUT", "Topik tidak ditemukan.");
  const parsed = topicContentSchema.safeParse(
    await generate(contentRequest(brief, outline, topic, segments))
  );
  if (!parsed.success) throw new ContentError("INVALID_OUTPUT", "Isi topik tidak sesuai skema.");
  const known = new Set(segments.map((s) => s.id));
  const topicFallbackRefs = keepKnownRefs(topic.sourceRefs, known);
  const resolveRefs = (rawRefs: string[]) => {
    const cleaned = keepKnownRefs(rawRefs, known);
    return cleaned.length > 0 || brief.sourceKind !== "material" ? cleaned : topicFallbackRefs;
  };
  const items = (raw: unknown[]) =>
    cleanItems(raw.map(pickItem), seen).map((i) =>
      relabel({ ...i, sourceRefs: resolveRefs(i.sourceRefs) })
    );
  const rawPractice = parsed.data.practiceMatching
    ? [...parsed.data.practice, parsed.data.practiceMatching]
    : parsed.data.practice;
  const content = {
    key: topicKey,
    lesson: parsed.data.lesson.map((b) => ({ ...b, sourceRefs: resolveRefs(b.sourceRefs) })),
    practice: items(rawPractice),
    challenge: items(parsed.data.challenge),
    recovery: items(parsed.data.recovery),
  };
  if (content.practice.length === 0) {
    throw new ContentError("INVALID_OUTPUT", "Tidak ada soal latihan yang sah.");
  }
  return content;
}

const MIN_CHALLENGE_ITEMS = 3;

/** Hanya soal yang jawabannya cocok dengan pengerjaan buta yang lolos. */
export async function verifyContent(
  generate: AiGenerator,
  brief: AdventureBrief,
  contents: TopicContent[],
  segments: SourceSegment[]
): Promise<TopicContent[]> {
  const all = contents.flatMap((c) => [...c.practice, ...c.challenge, ...c.recovery]);
  // Dibagi dua dan dikerjakan bersamaan, jadi waktu tunggunya kira-kira separuh.
  const half = Math.ceil(all.length / 2);
  const parts = [all.slice(0, half), all.slice(half)].filter((part) => part.length > 0);
  const checked = await Promise.all(
    parts.map(async (part) => {
      const raw = await generate(verifyRequest(brief, part, segments));
      if (!Array.isArray(raw)) throw new ContentError("INVALID_OUTPUT", "Hasil pemeriksaan tidak terbaca.");
      const answers = new Map(
        (raw as { i?: unknown; answer?: unknown }[]).map((r) => [Number(r?.i), String(r?.answer ?? "")])
      );
      return part.filter((item, i) => answerMatches(item, answers.get(i) ?? "X"));
    })
  );
  const verified = new Set(checked.flat());
  const kept = contents.map((c) => ({
    ...c,
    practice: c.practice.filter((i) => verified.has(i)),
    challenge: c.challenge.filter((i) => verified.has(i)),
    recovery: c.recovery.filter((i) => verified.has(i)),
  }));
  const enough =
    kept.every((c) => c.practice.length > 0) &&
    kept.reduce((sum, c) => sum + c.challenge.length, 0) >= MIN_CHALLENGE_ITEMS;
  if (!enough) throw new ContentError("INVALID_OUTPUT", "Terlalu banyak soal gagal diperiksa.");
  return kept;
}
