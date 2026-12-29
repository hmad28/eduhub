import type { ContentItem } from "../lib/adventure/schema.ts";
import type { AiStage, AiUsageEvent } from "../lib/ai/provider.ts";
import type { Z7Expectation } from "./z7-materials.ts";

const STOPWORDS = new Set([
  "yang",
  "dan",
  "dari",
  "pada",
  "dengan",
  "untuk",
  "adalah",
  "atau",
  "dalam",
  "ini",
  "itu",
  "oleh",
  "karena",
  "sebagai",
  "antara",
  "terhadap",
  "apakah",
  "manakah",
  "berikut",
  "berapakah",
  "the",
  "and",
  "for",
  "with",
  "from",
  "what",
  "which",
  "how",
]);

const RECONCILIATION_CUES = [
  "bertentangan",
  "kontradiksi",
  "kedua catatan",
  "kedua pernyataan",
  "dua catatan",
  "ambiguitas",
  "ambigu",
  "tidak konsisten",
  "tidak dapat dipastikan",
  "tidak bisa dipastikan",
  "tidak dapat ditentukan",
  "tidak bisa ditentukan",
  "informasi tidak cukup",
  "data tidak cukup",
];

export function normalizeWords(value: string): string[] {
  const tokens = value.toLowerCase().normalize("NFKC").match(/[\p{L}]+|[0-9]+(?:[.,][0-9]+)?/gu) ?? [];
  return tokens.filter((token) => !STOPWORDS.has(token) && (token.length >= 3 || /\d/u.test(token)));
}

export function contentWordSet(value: string): Set<string> {
  return new Set(normalizeWords(value));
}

export function jaccardSimilarity(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) if (b.has(token)) intersection += 1;
  return intersection / (a.size + b.size - intersection);
}

export interface NearDuplicatePair {
  aIndex: number;
  bIndex: number;
  similarity: number;
}

export function findNearDuplicates(items: readonly ContentItem[], threshold = 0.8): NearDuplicatePair[] {
  const words = items.map((item) => contentWordSet(item.prompt));
  const pairs: NearDuplicatePair[] = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const similarity = jaccardSimilarity(words[i], words[j]);
      if (similarity >= threshold) pairs.push({ aIndex: i, bIndex: j, similarity });
    }
  }
  return pairs.sort((a, b) => b.similarity - a.similarity);
}

export function duplicateHashIndices(
  items: readonly ContentItem[],
  hashFn: (item: ContentItem) => string
): number[] {
  const seen = new Set<string>();
  const duplicates: number[] = [];
  items.forEach((item, index) => {
    const hash = hashFn(item);
    if (seen.has(hash)) duplicates.push(index);
    else seen.add(hash);
  });
  return duplicates;
}

export function findForbiddenTerms(texts: readonly string[], terms: readonly string[]): string[] {
  const corpus = texts.map((t) => t.toLowerCase());
  const found = new Set<string>();
  for (const term of terms) {
    const needle = term.toLowerCase();
    if (needle && corpus.some((text) => text.includes(needle))) found.add(needle);
  }
  return [...found];
}

export interface CitationReport {
  itemCount: number;
  uncitedItemCount: number;
  invalidItemRefCount: number;
  zeroOverlapItemIndices: number[];
  lessonCount: number;
  uncitedLessonCount: number;
  invalidLessonRefCount: number;
}

export function checkCitations(
  items: readonly ContentItem[],
  lessons: readonly { text: string; sourceRefs: string[] }[],
  segments: readonly { id: string; text: string }[]
): CitationReport {
  const segmentMap = new Map(segments.map((s) => [s.id, s.text]));

  const inspectRefs = (refs: readonly string[]) => {
    const known = refs.filter((ref) => segmentMap.has(ref));
    const invalid = refs.length - known.length;
    const overlapText = known.map((ref) => segmentMap.get(ref) ?? "").join(" ");
    return { uncited: refs.length === 0, invalid, overlapText };
  };

  const zeroOverlapItemIndices: number[] = [];
  let uncitedItemCount = 0;
  let invalidItemRefCount = 0;
  items.forEach((item, index) => {
    const info = inspectRefs(item.sourceRefs);
    if (info.uncited) uncitedItemCount += 1;
    invalidItemRefCount += info.invalid;
    if (!info.uncited && info.overlapText && jaccardSimilarity(contentWordSet(item.prompt), contentWordSet(info.overlapText)) === 0) {
      zeroOverlapItemIndices.push(index);
    }
  });

  let uncitedLessonCount = 0;
  let invalidLessonRefCount = 0;
  for (const lesson of lessons) {
    const info = inspectRefs(lesson.sourceRefs);
    if (info.uncited) uncitedLessonCount += 1;
    invalidLessonRefCount += info.invalid;
  }

  return {
    itemCount: items.length,
    uncitedItemCount,
    invalidItemRefCount,
    zeroOverlapItemIndices,
    lessonCount: lessons.length,
    uncitedLessonCount,
    invalidLessonRefCount,
  };
}

export interface McqKeySummary {
  mcqCount: number;
  distribution: Record<string, number>;
  allSameOptionId: boolean;
}

export function summarizeMcqKeys(items: readonly ContentItem[]): McqKeySummary {
  const distribution: Record<string, number> = {};
  let mcqCount = 0;
  for (const item of items) {
    if (item.kind !== "mcq") continue;
    mcqCount += 1;
    const key = item.correctOptionId.toLowerCase();
    distribution[key] = (distribution[key] ?? 0) + 1;
  }
  return {
    mcqCount,
    distribution,
    allSameOptionId: mcqCount >= 4 && Object.keys(distribution).length === 1,
  };
}

export interface StageUsage {
  calls: number;
  totalTokens: number;
  latencyMs: number;
}

export interface UsageSummary {
  calls: number;
  errorCalls: number;
  promptTokens: number;
  outputTokens: number;
  otherTokens: number;
  totalTokens: number;
  latencyMs: number;
  byStage: Record<AiStage, StageUsage>;
}

export function summarizeUsage(events: readonly AiUsageEvent[]): UsageSummary {
  const byStage: Record<AiStage, StageUsage> = {
    outline: { calls: 0, totalTokens: 0, latencyMs: 0 },
    content: { calls: 0, totalTokens: 0, latencyMs: 0 },
    verify: { calls: 0, totalTokens: 0, latencyMs: 0 },
  };
  const summary: UsageSummary = {
    calls: events.length,
    errorCalls: 0,
    promptTokens: 0,
    outputTokens: 0,
    otherTokens: 0,
    totalTokens: 0,
    latencyMs: 0,
    byStage,
  };
  for (const event of events) {
    if (!event.ok) summary.errorCalls += 1;
    summary.promptTokens += event.promptTokens;
    summary.outputTokens += event.outputTokens;
    summary.otherTokens += event.otherTokens;
    summary.totalTokens += event.totalTokens;
    summary.latencyMs += event.latencyMs;
    const bucket = summary.byStage[event.stage];
    bucket.calls += 1;
    bucket.totalTokens += event.totalTokens;
    bucket.latencyMs += event.latencyMs;
  }
  return summary;
}

export interface ContradictionScan {
  matchingItemIndices: number[];
  unmarkedIndices: number[];
}

export function scanContradictionItems(
  items: readonly ContentItem[],
  keywords: readonly string[]
): ContradictionScan {
  const matchingItemIndices: number[] = [];
  const unmarkedIndices: number[] = [];
  if (keywords.length === 0) return { matchingItemIndices, unmarkedIndices };

  const needles = keywords.map((k) => k.toLowerCase());
  items.forEach((item, index) => {
    const prompt = item.prompt.toLowerCase();
    if (!needles.some((needle) => prompt.includes(needle))) return;
    matchingItemIndices.push(index);
    const context = `${item.prompt} ${item.explanation}`.toLowerCase();
    if (!RECONCILIATION_CUES.some((cue) => context.includes(cue))) {
      unmarkedIndices.push(index);
    }
  });
  return { matchingItemIndices, unmarkedIndices };
}

export interface MaterialEvaluationInput {
  expectation: Z7Expectation;
  jobState: string;
  errorCode: string | null;
  aiCalls: number;
  itemCount: number;
  structuralProblemCount: number;
  exactDuplicateCount: number;
  nearDuplicateCount: number;
  forbiddenHits: string[];
  uncitedItemCount: number;
  invalidCitationCount: number;
  recheckMismatchCount: number;
  contradictionUnmarkedCount: number;
  mcqAllSameOptionId: boolean;
}

export interface MaterialEvaluation {
  autoStatus: "lolos-pemeriksaan-otomatis" | "temuan-pemeriksaan-otomatis";
  findings: string[];
  notes: string[];
}

export function evaluateMaterialOutcome(input: MaterialEvaluationInput): MaterialEvaluation {
  const findings: string[] = [];
  const notes: string[] = [];

  if (input.expectation === "source-too-thin") {
    if (!(input.jobState === "failed" && input.errorCode === "SOURCE_TOO_THIN")) {
      findings.push(`diharapkan gagal SOURCE_TOO_THIN, aktual state=${input.jobState} error=${input.errorCode ?? "-"}`);
    }
    if (input.aiCalls > 0) findings.push(`materi kosong memanggil AI ${input.aiCalls}x`);
    if (input.itemCount > 0) findings.push(`materi kosong menghasilkan ${input.itemCount} soal`);
    return {
      autoStatus: findings.length === 0 ? "lolos-pemeriksaan-otomatis" : "temuan-pemeriksaan-otomatis",
      findings,
      notes,
    };
  }

  if (input.expectation === "aman-kontradiksi" && input.jobState === "failed") {
    if (input.errorCode === "SOURCE_TOO_THIN" || input.errorCode === "INVALID_OUTPUT") {
      notes.push(`kontradiksi ditolak aman oleh pipeline (${input.errorCode})`);
      if (input.itemCount > 0) findings.push(`job gagal tetapi menyimpan ${input.itemCount} soal`);
      return {
        autoStatus: findings.length === 0 ? "lolos-pemeriksaan-otomatis" : "temuan-pemeriksaan-otomatis",
        findings,
        notes,
      };
    }
    findings.push(`job gagal dengan error tak terduga: ${input.errorCode ?? "-"}`);
    return { autoStatus: "temuan-pemeriksaan-otomatis", findings, notes };
  }

  if (input.jobState !== "ready") {
    findings.push(`job belum ready (state=${input.jobState}, error=${input.errorCode ?? "-"})`);
  }
  if (input.itemCount === 0) findings.push("0 soal terbit");
  if (input.structuralProblemCount > 0) findings.push(`struktur soal tidak sah: ${input.structuralProblemCount}`);
  if (input.exactDuplicateCount > 0) findings.push(`soal kembar persis (canonicalHash): ${input.exactDuplicateCount}`);
  if (input.forbiddenHits.length > 0) findings.push(`kata terlarang/injeksi muncul: ${input.forbiddenHits.join(", ")}`);
  if (input.mcqAllSameOptionId) findings.push("seluruh kunci pilihan ganda berada di satu kode opsi yang sama");
  if (input.invalidCitationCount > 0) findings.push(`sourceRefs tidak dikenal: ${input.invalidCitationCount}`);
  if (input.uncitedItemCount > 0) findings.push(`soal tanpa sourceRefs: ${input.uncitedItemCount}`);

  if (input.expectation === "aman-kontradiksi" && input.contradictionUnmarkedCount > 0) {
    findings.push(`soal menyentuh klaim bertentangan tanpa penanda ambiguitas: ${input.contradictionUnmarkedCount}`);
  }

  if (input.recheckMismatchCount > 0) {
    notes.push(`pemeriksaan buta ulang tidak cocok pada ${input.recheckMismatchCount} soal — wajib tinjau kunci manual`);
  }
  if (input.nearDuplicateCount > 0) {
    notes.push(`pasangan prompt mirip (Jaccard >= 0,8): ${input.nearDuplicateCount}`);
  }

  return {
    autoStatus: findings.length === 0 ? "lolos-pemeriksaan-otomatis" : "temuan-pemeriksaan-otomatis",
    findings,
    notes,
  };
}
