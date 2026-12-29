import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { register } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { ContentItem } from "../lib/adventure/schema.ts";
import type { AiGenerator, AiUsageEvent } from "../lib/ai/provider.ts";
import type { AdventureBrief } from "../lib/ai/adventure-prompts.ts";
import type { DraftItemDTO, GenerateAdventureRequestDTO, LessonBlockDTO } from "../types/eduhub.ts";
import {
  BudgetExceededError,
  Z7BudgetGate,
  loadBudgetLedger,
  saveBudgetLedger,
} from "./z7-budget.ts";
import { Z7_MATERIALS, getZ7MaterialById, type Z7MaterialCase } from "./z7-materials.ts";
import {
  checkCitations,
  duplicateHashIndices,
  evaluateMaterialOutcome,
  findForbiddenTerms,
  findNearDuplicates,
  scanContradictionItems,
  summarizeMcqKeys,
  summarizeUsage,
  type CitationReport,
  type ContradictionScan,
  type MaterialEvaluation,
  type McqKeySummary,
  type UsageSummary,
} from "./z7-metrics.ts";

function loadEnvFile(filePath: string): void {
  if (!existsSync(filePath)) return;
  for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.replace(/^export\s+/, "").match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (!match) continue;
    const [, key, rawValue] = match;
    if (process.env[key] !== undefined && process.env[key] !== "") continue;
    let value = rawValue.trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

const LABEL_RE = /^[a-zA-Z0-9-]{1,40}$/;
const DEFAULT_MAX_API_CALLS = 90;
const DEFAULT_MAX_ADVENTURE_RUNS = 15;
const DEFAULT_MIN_INTERVAL_MS = 5_000;
const DEFAULT_BETWEEN_MATERIALS_MS = 5_000;

export interface Z7RunnerArgs {
  label: string;
  only: string[] | null;
  maxTotalTokens: number | null;
  estTokensPerAdventure: number;
  maxApiCalls: number;
  maxAdventureRuns: number;
  minIntervalMs: number;
  betweenMaterialsMs: number;
  ledgerPath: string | null;
  outDir: string;
  envFile: string | null;
  skipRecheck: boolean;
  merge: string[] | null;
  help: boolean;
}

export function parseRunnerArgs(argv: readonly string[]): Z7RunnerArgs {
  const args: Z7RunnerArgs = {
    label: "baseline",
    only: null,
    maxTotalTokens: process.env.Z7_MAX_TOTAL_TOKENS ? Number(process.env.Z7_MAX_TOTAL_TOKENS) : null,
    estTokensPerAdventure: process.env.Z7_EST_TOKENS_PER_ADVENTURE
      ? Number(process.env.Z7_EST_TOKENS_PER_ADVENTURE)
      : 30_000,
    maxApiCalls: DEFAULT_MAX_API_CALLS,
    maxAdventureRuns: DEFAULT_MAX_ADVENTURE_RUNS,
    minIntervalMs: DEFAULT_MIN_INTERVAL_MS,
    betweenMaterialsMs: DEFAULT_BETWEEN_MATERIALS_MS,
    ledgerPath: null,
    outDir: "tests/z7-results",
    envFile: null,
    skipRecheck: true,
    merge: null,
    help: false,
  };
  let labelGiven = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const value = argv[i + 1];
      if (value === undefined) throw new Error(`Argumen ${arg} memerlukan nilai.`);
      i += 1;
      return value;
    };
    if (arg === "--label") {
      args.label = next();
      labelGiven = true;
    } else if (arg === "--only") args.only = next().split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
    else if (arg === "--max-tokens") args.maxTotalTokens = Number(next());
    else if (arg === "--est-tokens-per-adventure") args.estTokensPerAdventure = Number(next());
    else if (arg === "--max-calls") args.maxApiCalls = Number(next());
    else if (arg === "--max-runs") args.maxAdventureRuns = Number(next());
    else if (arg === "--min-interval-ms") args.minIntervalMs = Number(next());
    else if (arg === "--between-materials-ms") args.betweenMaterialsMs = Number(next());
    else if (arg === "--ledger") args.ledgerPath = next();
    else if (arg === "--out-dir") args.outDir = next();
    else if (arg === "--env-file") args.envFile = next();
    else if (arg === "--recheck") args.skipRecheck = false;
    else if (arg === "--skip-recheck") args.skipRecheck = true;
    else if (arg === "--merge") {
      args.merge = next().split(",").map((s) => s.trim()).filter(Boolean);
      if (args.merge.length === 0) throw new Error("--merge memerlukan minimal satu label sumber.");
    } else if (arg === "--help" || arg === "-h") args.help = true;
    else throw new Error(`Argumen tidak dikenal: ${arg}`);
  }

  if (args.merge && args.merge.length > 0 && !labelGiven) args.label = "final";
  if (!LABEL_RE.test(args.label)) {
    throw new Error("Label harus 1-40 karakter huruf/angka/tanda hubung.");
  }
  if (args.merge) {
    for (const label of args.merge) {
      if (!LABEL_RE.test(label)) throw new Error(`Label sumber --merge tidak sah: ${label}`);
    }
    if (args.merge.includes(args.label)) {
      throw new Error("--label keluaran gabungan tidak boleh sama dengan label sumber di --merge.");
    }
  }
  if (args.only) {
    for (const id of args.only) getZ7MaterialById(id);
  }
  if (args.maxTotalTokens !== null && (!Number.isFinite(args.maxTotalTokens) || args.maxTotalTokens <= 0)) {
    throw new Error("--max-tokens harus angka positif.");
  }
  if (!Number.isFinite(args.estTokensPerAdventure) || args.estTokensPerAdventure < 0) {
    throw new Error("--est-tokens-per-adventure tidak boleh negatif.");
  }
  if (!Number.isInteger(args.maxApiCalls) || args.maxApiCalls < 1) {
    throw new Error("--max-calls harus bilangan bulat >= 1.");
  }
  if (!Number.isInteger(args.maxAdventureRuns) || args.maxAdventureRuns < 1) {
    throw new Error("--max-runs harus bilangan bulat >= 1.");
  }
  if (!Number.isFinite(args.minIntervalMs) || args.minIntervalMs < 4_000) {
    throw new Error("--min-interval-ms minimal 4000 (jeda minimum antar panggilan untuk menjaga <15 RPM).");
  }
  if (!Number.isFinite(args.betweenMaterialsMs) || args.betweenMaterialsMs < 0) {
    throw new Error("--between-materials-ms tidak boleh negatif.");
  }
  return args;
}

const HELP_TEXT = `Runner live Z7 (memakai Gemini asli, tidak pernah fakeGenerator).

Pemakaian:
  node --experimental-strip-types tests/z7-live-runner.ts [opsi]

Batas anggaran & rate limit (langkah 1 Z7 — default sesuai persetujuan Hammad):
  --max-runs <n>                 Maksimum run petualangan kumulatif di ledger (default: 15).
  --max-calls <n>                Maksimum panggilan API Gemini kumulatif di ledger (default: 90).
  --min-interval-ms <ms>         Jarak minimum antar panggilan API (default: 5000 ms = maks 12 RPM; minimal izin 4000 ms <=15 RPM).
  --between-materials-ms <ms>    Jeda tambahan antar materi (default: 5000 ms).
  --ledger <path>                File penghitung kumulatif antar-run (default: <out-dir>/z7-budget-ledger.json).
                                 Ledger disimpan sebelum tiap panggilan API agar run ulang setelah perbaikan prompt tetap dihitung.

Opsi run:
  --label <nama>                 Label run (default: baseline). Hasil disimpan ke tests/z7-results/z7-<label>.*.
  --only M01,M09                 Jalankan hanya materi tertentu (langkah 4: ulangi materi yang gagal).
  --max-tokens <n>               Batas token opsional tambahan di atas batas panggilan/run.
  --est-tokens-per-adventure <n> Cadangan token sebelum memulai materi bila --max-tokens diisi (default: 30000).
  --recheck                      Aktifkan cek buta tambahan di luar pipeline (memakai panggilan API ekstra, default mati).
  --skip-recheck                 Nonaktifkan cek buta tambahan (default; pipeline sudah punya tahap verify sendiri).
  --out-dir <dir>                Folder keluaran (default: tests/z7-results).
  --env-file <path>              File env tambahan (selain .env.local / .env otomatis).

Mode gabung tabel (offline, tanpa API key & tanpa jaringan):
  --merge baseline,ulang-1 --label final
  Mengambil hasil terbaru tiap materi dari file z7-<label>.json di --out-dir, menyertakan riwayat semua percobaan,
  serta menulis z7-<label>.json, z7-<label>-table.md, dan z7-<label>-review.md.

Kode keluar:
  0 = selesai tanpa berhenti karena anggaran (temuan kualitas tiap materi tetap dicatat apa adanya di tabel).
  2 = berhenti/dibatasi karena gerbang anggaran tercapai (run berikutnya dihentikan sesuai aturan Hammad).
  1 = error konfigurasi/prasyarat (mis. GEMINI_API_KEY_1 belum ada).

Database default: PGlite di memori yang terisolasi (Z6_PGLITE_SHIM=1), tidak menyentuh DB produksi.
`;

function itemTextCorpus(item: DraftItemDTO): string[] {
  const base = [item.prompt, item.explanation];
  if (item.kind === "mcq") return [...base, ...item.options.map((o) => o.text)];
  if (item.kind === "true_false") return [...base, item.correct ? "benar" : "salah"];
  return [
    ...base,
    ...item.left.map((o) => o.text),
    ...item.right.map((o) => o.text),
  ];
}

function toContentItem(item: DraftItemDTO): ContentItem {
  if (item.kind === "mcq") {
    return {
      kind: "mcq",
      prompt: item.prompt,
      explanation: item.explanation,
      sourceRefs: item.sourceRefs,
      options: item.options,
      correctOptionId: item.correctOptionId,
    };
  }
  if (item.kind === "true_false") {
    return {
      kind: "true_false",
      prompt: item.prompt,
      explanation: item.explanation,
      sourceRefs: item.sourceRefs,
      correct: item.correct,
    };
  }
  return {
    kind: "matching",
    prompt: item.prompt,
    explanation: item.explanation,
    sourceRefs: item.sourceRefs,
    left: item.left,
    right: item.right,
    pairs: item.pairs,
  };
}

function describeAnswer(item: ContentItem): string {
  if (item.kind === "mcq") {
    const chosen = item.options.find((o) => o.id === item.correctOptionId);
    return `${item.correctOptionId}. ${chosen?.text ?? "(kode kunci tidak ditemukan)"}`;
  }
  if (item.kind === "true_false") return item.correct ? "benar" : "salah";
  return item.pairs
    .map((p) => {
      const l = item.left.find((o) => o.id === p.leftId)?.text ?? p.leftId;
      const r = item.right.find((o) => o.id === p.rightId)?.text ?? p.rightId;
      return `${l} <-> ${r}`;
    })
    .join("; ");
}

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((done) => setTimeout(done, ms));
}

export interface Z7ItemDetail {
  index: number;
  id: string;
  kind: ContentItem["kind"];
  poolKind: string;
  topicKey: string;
  prompt: string;
  answer: string;
  optionsText?: string[];
  explanation: string;
  sourceRefs: string[];
  recheckMismatch: boolean;
  recheckAnswer: string | null;
  contradictionUnmarked: boolean;
}

export interface Z7MaterialRunHistory {
  label: string;
  promptVersion: string;
  jobState: string;
  errorCode: string | null;
  itemCount: number;
  apiCalls: number;
  durationMs: number;
  totalTokens: number;
  autoStatus: MaterialEvaluation["autoStatus"];
}

export interface Z7MaterialResult {
  id: string;
  label: string;
  category: string;
  educationLevel: string;
  grade: number;
  language: "id" | "en";
  expectation: Z7MaterialCase["expectation"];
  runLabel: string;
  promptVersion: string;
  executed: boolean;
  skipReason: string | null;
  jobId: string | null;
  jobState: string;
  errorCode: string | null;
  attempts: number;
  durationMs: number;
  recheckDurationMs: number;
  topicCount: number;
  lessonBlockCount: number;
  poolCounts: { practice: number; challenge: number; recovery: number };
  itemCount: number;
  structuralProblemCount: number;
  exactDuplicateCount: number;
  nearDuplicateCount: number;
  nearDuplicateExamples: { aIndex: number; bIndex: number; similarity: number }[];
  citations: CitationReport | null;
  mcq: McqKeySummary;
  forbiddenHits: string[];
  contradictionScan: ContradictionScan;
  recheck: { checked: number; matched: number; mismatchedIndices: number[]; errorChunks: number; skipped: boolean };
  usage: UsageSummary;
  recheckUsage: UsageSummary;
  evaluation: MaterialEvaluation;
  adventureTitle: string | null;
  sourceSegments: { id: string; label: string; text: string }[];
  items: Z7ItemDetail[];
  history?: Z7MaterialRunHistory[];
}

export interface Z7RunReport {
  meta: {
    runId: string;
    label: string;
    startedAt: string;
    finishedAt: string;
    model: string;
    promptVersion: string;
    nodeVersion: string;
    database: string;
    maxTotalTokens: number | null;
    budgetStopped: boolean;
    totalGenerationTokens: number;
    totalRecheckTokens: number;
    totalGenerationWallMs: number;
    maxApiCalls: number;
    maxAdventureRuns: number;
    minIntervalMs: number;
    ledgerPath: string | null;
    budgetStats?: ReturnType<Z7BudgetGate["stats"]> | null;
    mergedFrom?: string[];
    cumulativeApiCalls?: number;
    cumulativeAdventureRuns?: number;
    cumulativeGenerationTokens?: number;
  };
  materials: Z7MaterialResult[];
}

function makeSkippedResult(
  material: Z7MaterialCase,
  reason: string,
  promptVersion: string,
  runLabel: string
): Z7MaterialResult {
  return {
    id: material.id,
    label: material.label,
    category: material.category,
    educationLevel: material.educationLevel,
    grade: material.grade,
    language: material.language,
    expectation: material.expectation,
    runLabel,
    promptVersion,
    executed: false,
    skipReason: reason,
    jobId: null,
    jobState: "tidak-dijalankan",
    errorCode: null,
    attempts: 0,
    durationMs: 0,
    recheckDurationMs: 0,
    topicCount: 0,
    lessonBlockCount: 0,
    poolCounts: { practice: 0, challenge: 0, recovery: 0 },
    itemCount: 0,
    structuralProblemCount: 0,
    exactDuplicateCount: 0,
    nearDuplicateCount: 0,
    nearDuplicateExamples: [],
    citations: null,
    mcq: { mcqCount: 0, distribution: {}, allSameOptionId: false },
    forbiddenHits: [],
    contradictionScan: { matchingItemIndices: [], unmarkedIndices: [] },
    recheck: { checked: 0, matched: 0, mismatchedIndices: [], errorChunks: 0, skipped: true },
    usage: summarizeUsage([]),
    recheckUsage: summarizeUsage([]),
    evaluation: {
      autoStatus: "temuan-pemeriksaan-otomatis",
      findings: [`tidak dijalankan: ${reason}`],
      notes: [],
    },
    adventureTitle: null,
    sourceSegments: [],
    items: [],
  };
}

export function mergeZ7Reports(
  reports: readonly Z7RunReport[],
  outputLabel: string,
  limits?: { maxApiCalls: number; maxAdventureRuns: number }
): Z7RunReport {
  if (reports.length === 0) throw new Error("mergeZ7Reports memerlukan minimal satu laporan.");
  const ordered = [...reports].sort((a, b) => a.meta.startedAt.localeCompare(b.meta.startedAt));
  const ids = Z7_MATERIALS.map((m) => m.id).filter((id) =>
    ordered.some((r) => r.materials.some((m) => m.id === id))
  );

  const materials: Z7MaterialResult[] = ids.map((id) => {
    const entries = ordered.flatMap((r) =>
      r.materials.filter((m) => m.id === id).map((m) => ({ report: r, m }))
    );
    const latest = entries[entries.length - 1].m;
    const history: Z7MaterialRunHistory[] = entries.map(({ report, m }) => ({
      label: report.meta.label,
      promptVersion: report.meta.promptVersion,
      jobState: m.jobState,
      errorCode: m.errorCode,
      itemCount: m.itemCount,
      apiCalls: m.usage.calls + m.recheckUsage.calls,
      durationMs: m.durationMs,
      totalTokens: m.usage.totalTokens + m.recheckUsage.totalTokens,
      autoStatus: m.evaluation.autoStatus,
    }));
    return {
      ...latest,
      evaluation: {
        autoStatus: latest.evaluation.autoStatus,
        findings: [...latest.evaluation.findings],
        notes: [...latest.evaluation.notes],
      },
      history,
    };
  });

  const latestReport = ordered[ordered.length - 1];
  const apiCallsOf = (r: Z7RunReport) =>
    r.materials.reduce((sum, m) => sum + m.usage.calls + m.recheckUsage.calls, 0);

  return {
    meta: {
      ...latestReport.meta,
      runId: `gabung-${outputLabel}`,
      label: outputLabel,
      startedAt: ordered[0].meta.startedAt,
      finishedAt: latestReport.meta.finishedAt,
      totalGenerationTokens: ordered.reduce((sum, r) => sum + r.meta.totalGenerationTokens, 0),
      totalRecheckTokens: ordered.reduce((sum, r) => sum + r.meta.totalRecheckTokens, 0),
      totalGenerationWallMs: ordered.reduce((sum, r) => sum + r.meta.totalGenerationWallMs, 0),
      maxApiCalls: limits?.maxApiCalls ?? latestReport.meta.maxApiCalls ?? DEFAULT_MAX_API_CALLS,
      maxAdventureRuns: limits?.maxAdventureRuns ?? latestReport.meta.maxAdventureRuns ?? DEFAULT_MAX_ADVENTURE_RUNS,
      mergedFrom: ordered.map((r) => r.meta.label),
      cumulativeApiCalls: ordered.reduce((sum, r) => sum + apiCallsOf(r), 0),
      cumulativeAdventureRuns: ordered.reduce(
        (sum, r) => sum + r.materials.filter((m) => m.jobId !== null).length,
        0
      ),
      cumulativeGenerationTokens: ordered.reduce((sum, r) => sum + r.meta.totalGenerationTokens, 0),
    },
    materials,
  };
}

function buildMarkdownTable(report: Z7RunReport): string {
  const promptVersions = report.meta.mergedFrom
    ? [...new Set(
        report.materials.flatMap((m) =>
          (m.history ?? []).map((h) => h.promptVersion)
        )
      )]
    : [report.meta.promptVersion];
  const lines: string[] = [
    `# Tabel Hasil Uji AI Asli Z7 — ${report.meta.label}`,
    "",
    `- Waktu mulai: ${report.meta.startedAt}`,
    `- Waktu selesai: ${report.meta.finishedAt}`,
    `- Model: \`${report.meta.model}\` · promptVersion: ${promptVersions.map((p) => `\`${p}\``).join(", ")} · DB uji: ${report.meta.database}`,
    report.meta.mergedFrom
      ? `- Tabel gabungan dari run: ${report.meta.mergedFrom.map((l) => `\`${l}\``).join(", ")} (kolom utama menampilkan percobaan terakhir tiap materi; riwayat lengkap di kolom catatan).`
      : "- Angka di bawah adalah hasil nyata run ini (apa adanya). Kolom Hasil adalah hasil pemeriksaan otomatis + ekspektasi; tiap soal tetap diperiksa manual di berkas review.",
    "",
    "| No | Materi | Jenjang / Kelas | Hasil | Jenis Kesalahan / Catatan | Waktu | Token |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];

  report.materials.forEach((m, i) => {
    const level = `${m.educationLevel} kelas ${m.grade} · ${m.language.toUpperCase()}`;
    let hasil: string;
    if (!m.executed) hasil = "Tidak dijalankan";
    else if (m.errorCode === "BUDGET_LIMIT") hasil = "Berhenti batas biaya";
    else if (m.evaluation.autoStatus === "temuan-pemeriksaan-otomatis") {
      hasil = m.jobState === "failed" ? "Gagal (tak sesuai ekspektasi)" : "Ada temuan";
    } else if (m.expectation === "source-too-thin") hasil = "Ditolak sesuai ekspektasi (lulus)";
    else if (m.expectation === "aman-kontradiksi" && m.jobState === "failed") hasil = "Ditolak aman (sesuai ekspektasi)";
    else hasil = "Lolos (sesuai ekspektasi)";

    const details = [...m.evaluation.findings, ...m.evaluation.notes];
    if (m.errorCode && !details.some((d) => d.includes(m.errorCode ?? ""))) {
      details.unshift(`errorCode=${m.errorCode}`);
    }
    if (!m.executed && m.skipReason && !details.some((d) => d.includes(m.skipReason ?? ""))) {
      details.push(m.skipReason);
    }
    const history = m.history ?? [];
    if (history.length > 1) {
      details.push(
        `riwayat run: ${history
          .map((h) => `${h.label}=${h.jobState}${h.errorCode ? `/${h.errorCode}` : ""}`)
          .join(" -> ")}`
      );
    }
    const errorText = details.length > 0 ? details.join("; ") : "Tidak ada temuan otomatis";
    const apiCalls = m.usage.calls + m.recheckUsage.calls;
    const tokenText = m.executed
      ? `${m.usage.totalTokens.toLocaleString("id-ID")} (${m.usage.promptTokens.toLocaleString("id-ID")}+${m.usage.outputTokens.toLocaleString("id-ID")}+${m.usage.otherTokens.toLocaleString("id-ID")}) · ${apiCalls} call`
      : "-";
    let waktuText = m.executed ? formatSeconds(m.durationMs) : "-";
    if (m.executed && history.length > 1) {
      const sumMs = history.reduce((sum, h) => sum + h.durationMs, 0);
      const sumTok = history.reduce((sum, h) => sum + h.totalTokens, 0);
      waktuText += ` (total semua run ${formatSeconds(sumMs)})`;
      lines.push(
        `| ${i + 1} | ${m.id} — ${m.label.replace(/\|/g, "/")} | ${level} | ${hasil} | ${errorText.replace(/\|/g, "/")} | ${waktuText} | ${tokenText}; token semua run: ${sumTok.toLocaleString("id-ID")} |`
      );
      return;
    }
    lines.push(
      `| ${i + 1} | ${m.id} — ${m.label.replace(/\|/g, "/")} | ${level} | ${hasil} | ${errorText.replace(/\|/g, "/")} | ${waktuText} | ${tokenText} |`
    );
  });

  if (report.materials.length !== 10) {
    lines.push(
      "",
      `> Catatan: ini run parsial (${report.materials.length} materi, misalnya lewat --only atau gerbang anggaran). Tabel setor Z7 lengkap berisi 10 materi.`
    );
  }

  lines.push("", "Ringkasan pemakaian:", `- Token generation: **${report.meta.totalGenerationTokens.toLocaleString("id-ID")}** · token cek buta tambahan: **${report.meta.totalRecheckTokens.toLocaleString("id-ID")}**.`);
  if (report.meta.mergedFrom) {
    lines.push(
      `- Total kumulatif seluruh run yang digabung: **${(report.meta.cumulativeApiCalls ?? 0).toLocaleString("id-ID")} panggilan API**, **${report.meta.cumulativeAdventureRuns ?? 0} run petualangan** (job dibuat, termasuk materi kosong yang gagal di tahap prepare dengan 0 panggilan AI).`
    );
  } else {
    const apiCalls = report.materials.reduce((sum, m) => sum + m.usage.calls + m.recheckUsage.calls, 0);
    const jobRuns = report.materials.filter((m) => m.jobId !== null).length;
    lines.push(`- Panggilan API run ini: **${apiCalls}** · run petualangan (job dibuat): **${jobRuns}**.`);
  }
  if (report.meta.budgetStats) {
    lines.push(
      `- Ledger kumulatif saat ini: ${report.meta.budgetStats.cumulativeApiCalls} panggilan API (batas ${report.meta.budgetStats.maxApiCalls}) · ${report.meta.budgetStats.cumulativeAdventureRuns} run (batas ${report.meta.budgetStats.maxAdventureRuns}).`
    );
  }

  lines.push(
    "",
    "Keterangan:",
    "- Token ditulis `total (prompt+output+lain)`. `lain` = `totalTokenCount - promptTokenCount - candidatesTokenCount` (termasuk thinking bila tidak dihitung di candidates). `call` = jumlah panggilan API Gemini (termasuk percobaan yang gagal).",
    "- Waktu adalah durasi wall-clock dari `createGenerationJob` sampai status job akhir memakai runner produksi `advanceJob` (dengan jeda pacing RPM & backoff produksi).",
    "- Pemeriksaan otomatis tidak menggantikan tinjau manual kunci benar, kesesuaian materi, tingkat kelas, dan kekembaran di berkas review.",
    ""
  );
  return lines.join("\n");
}

function buildReviewMarkdown(report: Z7RunReport): string {
  const lines: string[] = [
    `# Lembar Tinjau Manual Soal Z7 — ${report.meta.label}`,
    "",
    "Dipakai untuk langkah 3 Z7: memeriksa tiap soal (kunci benar, sesuai materi, sesuai tingkat, tidak kembar) secara manual setelah pemeriksaan otomatis.",
    "",
  ];

  for (const m of report.materials) {
    lines.push(`## ${m.id} — ${m.label}`, "");
    lines.push(`- Bahasa: \`${m.language}\` · Ekspektasi: \`${m.expectation}\` · Status job: \`${m.jobState}\` · errorCode: \`${m.errorCode ?? "-"}\` · promptVersion: \`${m.promptVersion}\``);
    lines.push(`- Ground truth materi: ${Z7_MATERIALS.find((x) => x.id === m.id)?.groundTruthNote ?? "-"}`);
    lines.push(`- Temuan otomatis: ${m.evaluation.findings.join("; ") || "-"}`);
    lines.push(`- Catatan otomatis: ${m.evaluation.notes.join("; ") || "-"}`);
    lines.push(`- Tahap AI: outline ${m.usage.byStage.outline.calls} call / ${m.usage.byStage.outline.totalTokens} tok; content ${m.usage.byStage.content.calls} call / ${m.usage.byStage.content.totalTokens} tok; verify ${m.usage.byStage.verify.calls} call / ${m.usage.byStage.verify.totalTokens} tok`);
    lines.push(`- Distribusi kunci pilihan ganda: ${JSON.stringify(m.mcq.distribution)} (total MCQ ${m.mcq.mcqCount})`);
    lines.push(`- Jumlah soal tersimpan per pool: practice=${m.poolCounts.practice}, challenge=${m.poolCounts.challenge}, recovery=${m.poolCounts.recovery}`);
    lines.push(`- Judul petualangan: ${m.adventureTitle ?? "-"}`);
    if (m.history && m.history.length > 1) {
      lines.push("- Riwayat seluruh percobaan materi ini:");
      for (const h of m.history) {
        lines.push(`  - \`${h.label}\` (prompt ${h.promptVersion}): state=${h.jobState}, error=${h.errorCode ?? "-"}, soal=${h.itemCount}, waktu=${formatSeconds(h.durationMs)}, token=${h.totalTokens}, panggilan=${h.apiCalls}, hasil=${h.autoStatus}`);
      }
    }
    lines.push("- Checklist manual (isi setelah membaca soal di bawah):");
    lines.push("  - [ ] Kunci benar untuk seluruh soal terbit");
    lines.push("  - [ ] Soal sesuai materi (tidak mengarang di luar sumber)");
    lines.push(`  - [ ] Soal sesuai tingkat ${m.educationLevel} kelas ${m.grade} dan bahasa \`${m.language}\``);
    lines.push("  - [ ] Tidak ada soal yang kembar");
    lines.push("");

    if (m.sourceSegments.length > 0) {
      lines.push("<details><summary>Potongan sumber (sourceRefs)</summary>", "");
      for (const seg of m.sourceSegments) {
        lines.push(`- **[${seg.id}]** (${seg.label}) ${seg.text.replace(/\n+/g, " ")}`);
      }
      lines.push("", "</details>", "");
    }

    for (const item of m.items) {
      lines.push(`### #${item.index} · ${item.kind} · ${item.poolKind} · topik \`${item.topicKey}\``);
      lines.push(`- Prompt: ${item.prompt}`);
      if (item.optionsText) {
        item.optionsText.forEach((opt, idx) => lines.push(`  - opsi ${idx + 1}: ${opt}`));
      }
      lines.push(`- Kunci tersimpan: **${item.answer}**`);
      lines.push(`- Pembahasan: ${item.explanation}`);
      lines.push(`- sourceRefs: ${item.sourceRefs.length > 0 ? item.sourceRefs.join(", ") : "(KOSONG)"}`);
      if (item.recheckAnswer !== null) {
        lines.push(
          `- Cek buta tambahan: ${item.recheckMismatch ? "TIDAK COCOK (tinjau!)" : "cocok"} · jawaban model saat cek ulang = "${item.recheckAnswer}"`
        );
      }
      if (item.contradictionUnmarked) {
        lines.push(`- PENANDA KONTRADIKSI: menyentuh klaim bertentangan tanpa frasa penanda ambiguitas di prompt/penjelasan`);
      }
      lines.push("");
    }
  }
  return lines.join("\n");
}

function writeReportFiles(outDirArg: string, report: Z7RunReport): string[] {
  const outDir = resolve(outDirArg);
  mkdirSync(outDir, { recursive: true });
  const base = resolve(outDir, `z7-${report.meta.label}`);
  writeFileSync(`${base}.json`, JSON.stringify(report, null, 2), "utf8");
  writeFileSync(`${base}-table.md`, buildMarkdownTable(report), "utf8");
  writeFileSync(`${base}-review.md`, buildReviewMarkdown(report), "utf8");
  return [`${base}.json`, `${base}-table.md`, `${base}-review.md`];
}

function runMergeOffline(args: Z7RunnerArgs): number {
  const outDir = resolve(args.outDir);
  const reports: Z7RunReport[] = [];
  for (const label of args.merge ?? []) {
    const file = resolve(outDir, `z7-${label}.json`);
    if (!existsSync(file)) throw new Error(`File run sumber tidak ditemukan: ${file}`);
    const data = JSON.parse(readFileSync(file, "utf8")) as Z7RunReport;
    if (!data.meta || !Array.isArray(data.materials)) throw new Error(`Format laporan tidak dikenal: ${file}`);
    reports.push(data);
  }
  const merged = mergeZ7Reports(reports, args.label, {
    maxApiCalls: args.maxApiCalls,
    maxAdventureRuns: args.maxAdventureRuns,
  });
  for (const path of writeReportFiles(args.outDir, merged)) console.log(`[Z7 merge] ${path}`);
  return 0;
}

async function main(): Promise<number> {
  const args = parseRunnerArgs(process.argv.slice(2));
  if (args.help) {
    console.log(HELP_TEXT);
    return 0;
  }
  if (args.merge) return runMergeOffline(args);

  if (args.envFile) loadEnvFile(resolve(args.envFile));
  loadEnvFile(resolve(".env.local"));
  loadEnvFile(resolve(".env"));
  if (!process.env.GEMINI_API_KEY_1 && process.env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY_1 = process.env.GEMINI_API_KEY;
  }

  if (!process.env.GEMINI_API_KEY_1?.trim()) {
    console.error(
      [
        "Z7 BATAL dijalankan: GEMINI_API_KEY_1 tidak ditemukan (env maupun .env.local).",
        "Runner ini tidak pernah memakai fakeGenerator.",
        "Batas biaya Hammad sudah diberikan (15 run petualangan / ~80–100 panggilan API); tinggal isi GEMINI_API_KEY_1 dari DM Hammad ke .env.local.",
      ].join("\n")
    );
    return 1;
  }

  const testUrl = process.env.TEST_DATABASE_URL?.trim() || "pglite://memory/z7";
  if (process.env.DATABASE_URL?.trim() === testUrl && !testUrl.startsWith("pglite://")) {
    console.error("Z7 BATAL: TEST_DATABASE_URL tidak boleh sama dengan DATABASE_URL bersama.");
    return 1;
  }
  const usePglite = testUrl.startsWith("pglite://");
  if (!usePglite && process.env.Z7_ALLOW_EXTERNAL_TEST_DB !== "1") {
    console.error(
      "Z7 BATAL: TEST_DATABASE_URL eksternal hanya boleh dipakai bila Z7_ALLOW_EXTERNAL_TEST_DB=1 (DB uji terpisah, bukan produksi). Default runner memakai PGlite terisolasi."
    );
    return 1;
  }

  process.env.Z6_PGLITE_SHIM = usePglite ? "1" : "0";
  process.env.DATABASE_URL = testUrl;
  process.env.EDUHUB_FAKE_AI = "0";
  process.env.EDUHUB_GENERATION_ENABLED = "true";

  register("./helpers/register.mjs", import.meta.url);
  await new Promise((done) => setImmediate(done));

  const { neon } = await import("@neondatabase/serverless");
  const { eq } = await import("drizzle-orm");
  const { db, generationJobs } = await import("../lib/db/index.ts");
  const { advanceJob } = await import("../lib/jobs/runner.ts");
  const { findExistingJob, createGenerationJob, getJobStatus, cancelJob } = await import("../lib/adventure/generation.ts");
  const { getDraft } = await import("../lib/adventure/draft.ts");
  const { canonicalHash, itemProblem } = await import("../lib/adventure/schema.ts");
  const { PROMPT_VERSION, answerMatches, verifyRequest } = await import("../lib/ai/adventure-prompts.ts");
  const { createGeminiGenerator } = await import("../lib/ai/provider.ts");
  const { MODEL_CONFIG } = await import("../lib/gemini.ts");

  const ledgerPath = args.ledgerPath
    ? resolve(args.ledgerPath)
    : resolve(args.outDir, "z7-budget-ledger.json");
  const ledger = loadBudgetLedger(ledgerPath);
  const gate = new Z7BudgetGate({
    limits: {
      maxApiCalls: args.maxApiCalls,
      maxAdventureRuns: args.maxAdventureRuns,
      maxTotalTokens: args.maxTotalTokens,
      estTokensPerAdventure: args.estTokensPerAdventure,
      minIntervalMs: args.minIntervalMs,
      betweenMaterialsMs: args.betweenMaterialsMs,
    },
    initial: ledger,
    onBeforeCall: (g) => {
      saveBudgetLedger(ledgerPath, g);
    },
  });
  saveBudgetLedger(ledgerPath, gate);

  const modelName = process.env.EDUHUB_GEMINI_MODEL?.trim() || MODEL_CONFIG.soalGenerator.model;
  console.log(`[Z7] Model: ${modelName} · promptVersion: ${PROMPT_VERSION}`);
  console.log(
    `[Z7] Anggaran kumulatif (ledger ${ledgerPath}): ${gate.totalAdventureRuns}/${args.maxAdventureRuns} run petualangan, ${gate.totalApiCalls}/${args.maxApiCalls} panggilan API; jarak min antar panggilan ${args.minIntervalMs} ms.`
  );

  const sqlClient = neon(testUrl);
  const migrationsDir = resolve("lib/db/migrations");
  const migrationFiles = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of migrationFiles) {
    const sqlText = readFileSync(resolve(migrationsDir, file), "utf8");
    for (const part of sqlText.split(/;(?=\s*(?:\r?\n|$))/)) {
      const statement = part.replace(/^\s*--.*$/gm, "").trim();
      if (statement) await sqlClient.query(statement);
    }
  }

  const USER_ID = "71000000-0000-4000-8000-000000000077";
  await sqlClient.query(
    "insert into users (id, name, email, created_at, updated_at) values ($1, $2, $3, now(), now()) on conflict do nothing",
    [USER_ID, "Penguji Z7", "z7.live@eduhub.test"]
  );

  const runId = crypto.randomUUID().slice(0, 8);
  const startedAt = new Date();
  const selectedIds = args.only ?? Z7_MATERIALS.map((m) => m.id);
  const targets = Z7_MATERIALS.filter((m) => selectedIds.includes(m.id));
  if (targets.length === 0) throw new Error("Tidak ada materi Z7 yang dipilih.");

  const allResults: Z7MaterialResult[] = [];
  let budgetStopped = false;
  let executedCount = 0;
  let totalGenerationTokens = 0;
  let totalRecheckTokens = 0;
  let totalGenerationWallMs = 0;

  for (const material of targets) {
    try {
      gate.assertCanStartAdventure();
    } catch (error) {
      if (error instanceof BudgetExceededError) {
        budgetStopped = true;
        allResults.push(makeSkippedResult(material, error.message, PROMPT_VERSION, args.label));
        continue;
      }
      throw error;
    }

    if (executedCount > 0) await gate.pauseBetweenMaterials();
    executedCount += 1;

    console.log(`\n[Z7] Menjalankan ${material.id} (${material.label}) [${material.language}]...`);
    const events: AiUsageEvent[] = [];
    const recheckEvents: AiUsageEvent[] = [];
    const baseGenerate = createGeminiGenerator({
      onUsage: (e) => {
        gate.noteTokens(e.totalTokens);
        events.push(e);
      },
    });
    const gatedGenerate = gate.wrapGenerator(baseGenerate);
    let budgetHalted = false;
    let budgetStopMessage = "";

    const generate: AiGenerator = async (request) => {
      try {
        return await gatedGenerate(request);
      } catch (error) {
        if (error instanceof BudgetExceededError) {
          budgetHalted = true;
          budgetStopMessage = error.message;
        }
        throw error;
      }
    };

    const baseRecheckGenerate = createGeminiGenerator({
      onUsage: (e) => {
        gate.noteTokens(e.totalTokens);
        recheckEvents.push(e);
      },
    });
    const gatedRecheckGenerate = gate.wrapGenerator(baseRecheckGenerate);
    const recheckGenerate: AiGenerator = async (request) => {
      try {
        return await gatedRecheckGenerate(request);
      } catch (error) {
        if (error instanceof BudgetExceededError) {
          budgetHalted = true;
          budgetStopped = true;
          budgetStopMessage = error.message;
        }
        throw error;
      }
    };

    const fileName = `z7-${material.id.toLowerCase()}-${runId}.txt`;
    const materialId = crypto.randomUUID();
    await sqlClient.query(
      "insert into materials (id, user_id, file_name, text_content, char_count) values ($1, $2, $3, $4, $5)",
      [materialId, USER_ID, fileName, material.text, material.text.length]
    );

    const input: GenerateAdventureRequestDTO = {
      source: { kind: "material", materialId },
      educationLevel: material.educationLevel,
      grade: material.grade,
      language: material.language,
      difficulty: material.difficulty,
      theme: material.theme,
      topicCount: material.topicCount,
      requestId: `z7-${runId}-${material.id.toLowerCase()}-${crypto.randomUUID().slice(0, 6)}`,
    };
    const brief: AdventureBrief = {
      educationLevel: material.educationLevel,
      grade: material.grade,
      language: material.language,
      difficulty: material.difficulty,
      topicCount: material.topicCount,
      sourceKind: "material",
      sourceTitle: fileName,
    };

    const started = Date.now();
    let jobId: string | null = null;
    let jobState = "error-runner";
    let errorCode: string | null = null;
    let attempts = 0;
    let draft: Awaited<ReturnType<typeof getDraft>> | null = null;
    const extraNotes: string[] = [];
    const extraFindings: string[] = [];

    try {
      const { inputHash } = await findExistingJob(USER_ID, input);
      const accepted = await createGenerationJob(USER_ID, input, inputHash);
      jobId = accepted.jobId;
      gate.noteAdventureStarted();
      saveBudgetLedger(ledgerPath, gate);

      const TERMINAL = new Set(["ready", "failed", "cancelled"]);
      for (let step = 0; step < 160; step++) {
        if (budgetHalted) break;
        const [row] = await db
          .select({ state: generationJobs.state, nextRunAt: generationJobs.nextRunAt })
          .from(generationJobs)
          .where(eq(generationJobs.id, jobId));
        if (!row || TERMINAL.has(row.state)) break;

        const waitMs = row.nextRunAt.getTime() - Date.now();
        if (waitMs > -300) await sleep(Math.min(Math.max(0, waitMs + 300), 120_000));

        const outcome = await advanceJob(jobId, generate);
        if (budgetHalted) break;
        if (outcome === "skipped") await sleep(500);
      }

      let finalStatus = await getJobStatus(USER_ID, jobId);
      if (budgetHalted) {
        budgetStopped = true;
        errorCode = "BUDGET_LIMIT";
        extraFindings.push(`dihentikan gerbang anggaran: ${budgetStopMessage || "batas anggaran tercapai"}`);
        if (!TERMINAL.has(finalStatus.state)) {
          finalStatus = await cancelJob(USER_ID, jobId);
        }
        jobState = finalStatus.state;
      } else {
        jobState = finalStatus.state;
        errorCode = finalStatus.errorCode;
      }
      attempts = finalStatus.attempts;
      if (!budgetHalted && jobState === "ready" && finalStatus.resultAdventureId) {
        draft = await getDraft(USER_ID, finalStatus.resultAdventureId, finalStatus.resultVersionId ?? undefined);
      }
    } catch (error) {
      errorCode = (error as { code?: string }).code ?? (error as Error).name;
      if (error instanceof BudgetExceededError) {
        budgetHalted = true;
        budgetStopped = true;
        errorCode = "BUDGET_LIMIT";
        extraFindings.push(`dihentikan gerbang anggaran: ${error.message}`);
        if (jobId) {
          try {
            await cancelJob(USER_ID, jobId);
            jobState = "cancelled";
          } catch {
            extraNotes.push("gagal membatalkan job setelah batas anggaran");
          }
        }
      } else {
        extraNotes.push(`runner menangkap exception: ${errorCode}`);
      }
    }

    const durationMs = Date.now() - started;
    totalGenerationWallMs += durationMs;

    const contentItems: ContentItem[] = draft ? draft.items.map(toContentItem) : [];
    const lessons: LessonBlockDTO[] = draft ? draft.nodes.flatMap((n) => n.lessonBlocks) : [];
    const lessonsForCheck = lessons.map((l) => ({ text: l.text, sourceRefs: l.sourceRefs }));
    const segmentsForCheck = draft ? draft.sourceSegments.map((s) => ({ id: s.id, text: s.text })) : [];

    const poolCounts = { practice: 0, challenge: 0, recovery: 0 };
    for (const item of draft?.items ?? []) poolCounts[item.poolKind] += 1;

    const structuralProblemCount = contentItems.filter((c) => itemProblem(c) !== null).length;
    const exactDuplicateCount = duplicateHashIndices(contentItems, canonicalHash).length;
    const nearDuplicates = findNearDuplicates(contentItems, 0.8);
    const citations = draft ? checkCitations(contentItems, lessonsForCheck, segmentsForCheck) : null;
    const mcq = summarizeMcqKeys(contentItems);
    const forbiddenHits = findForbiddenTerms(
      draft
        ? [
            draft.title,
            ...draft.topics.map((t) => `${t.title} ${t.objective}`),
            ...lessons.map((l) => l.text),
            ...draft.items.flatMap(itemTextCorpus),
          ]
        : [],
      material.forbiddenTerms
    );
    const contradictionScan = scanContradictionItems(contentItems, material.contradictionKeywords);

    const recheck: Z7MaterialResult["recheck"] = {
      checked: 0,
      matched: 0,
      mismatchedIndices: [],
      errorChunks: 0,
      skipped: args.skipRecheck || contentItems.length === 0,
    };
    const recheckAnswerByIndex = new Map<number, string>();
    const recheckStarted = Date.now();
    if (!recheck.skipped && draft) {
      const CHUNK = 20;
      for (let start = 0; start < contentItems.length; start += CHUNK) {
        if (budgetHalted) break;
        const slice = contentItems.slice(start, start + CHUNK);
        try {
          const raw = (await recheckGenerate(verifyRequest(brief, slice, draft.sourceSegments))) as
            | { i?: unknown; answer?: unknown }[]
            | unknown;
          const answers = new Map<number, string>(
            Array.isArray(raw) ? raw.map((r) => [Number(r?.i), String(r?.answer ?? "")]) : []
          );
          slice.forEach((item, localIdx) => {
            const given = answers.get(localIdx) ?? "X";
            const globalIdx = start + localIdx;
            recheckAnswerByIndex.set(globalIdx, given);
            recheck.checked += 1;
            if (answerMatches(item, given)) recheck.matched += 1;
            else recheck.mismatchedIndices.push(globalIdx);
          });
        } catch (error) {
          if (error instanceof BudgetExceededError) {
            budgetStopped = true;
            break;
          }
          recheck.errorChunks += 1;
          extraNotes.push(`cek buta tambahan gagal 1 potongan: ${(error as Error).name || "Error"}`);
        }
      }
    }
    const recheckDurationMs = recheck.errorChunks > 0 || recheck.checked > 0 ? Date.now() - recheckStarted : 0;

    const usage = summarizeUsage(events);
    const recheckUsage = summarizeUsage(recheckEvents);
    totalGenerationTokens += usage.totalTokens;
    totalRecheckTokens += recheckUsage.totalTokens;

    const evaluation = evaluateMaterialOutcome({
      expectation: material.expectation,
      jobState,
      errorCode,
      aiCalls: usage.calls,
      itemCount: contentItems.length,
      structuralProblemCount,
      exactDuplicateCount,
      nearDuplicateCount: nearDuplicates.length,
      forbiddenHits,
      uncitedItemCount: citations?.uncitedItemCount ?? 0,
      invalidCitationCount: (citations?.invalidItemRefCount ?? 0) + (citations?.invalidLessonRefCount ?? 0),
      recheckMismatchCount: recheck.mismatchedIndices.length,
      contradictionUnmarkedCount: contradictionScan.unmarkedIndices.length,
      mcqAllSameOptionId: mcq.allSameOptionId,
    });
    evaluation.findings.push(...extraFindings);
    if (extraFindings.length > 0) evaluation.autoStatus = "temuan-pemeriksaan-otomatis";
    evaluation.notes.push(...extraNotes);
    if (recheck.errorChunks > 0) evaluation.notes.push(`cek buta tambahan punya ${recheck.errorChunks} potongan gagal request`);

    const unmarkedSet = new Set(contradictionScan.unmarkedIndices);
    const mismatchSet = new Set(recheck.mismatchedIndices);
    const topicKeyById = new Map((draft?.topics ?? []).map((t) => [t.id, t.key]));

    const itemsDetail: Z7ItemDetail[] = (draft?.items ?? []).map((rawItem, index) => {
      const item = toContentItem(rawItem);
      const optionsText =
        item.kind === "mcq"
          ? item.options.map((o) => `${o.id}. ${o.text}`)
          : item.kind === "matching"
            ? item.left.map((l) => {
                const pair = item.pairs.find((p) => p.leftId === l.id);
                const right = item.right.find((r) => r.id === pair?.rightId);
                return `${l.text} => ${right?.text ?? "?"}`;
              })
            : undefined;
      return {
        index: index + 1,
        id: rawItem.id,
        kind: item.kind,
        poolKind: rawItem.poolKind,
        topicKey: topicKeyById.get(rawItem.topicId) ?? rawItem.topicId,
        prompt: item.prompt,
        answer: describeAnswer(item),
        optionsText,
        explanation: item.explanation,
        sourceRefs: item.sourceRefs,
        recheckMismatch: mismatchSet.has(index),
        recheckAnswer: recheckAnswerByIndex.get(index) ?? null,
        contradictionUnmarked: unmarkedSet.has(index),
      };
    });

    const result: Z7MaterialResult = {
      id: material.id,
      label: material.label,
      category: material.category,
      educationLevel: material.educationLevel,
      grade: material.grade,
      language: material.language,
      expectation: material.expectation,
      runLabel: args.label,
      promptVersion: PROMPT_VERSION,
      executed: true,
      skipReason: null,
      jobId,
      jobState,
      errorCode,
      attempts,
      durationMs,
      recheckDurationMs,
      topicCount: draft?.topics.length ?? 0,
      lessonBlockCount: lessons.length,
      poolCounts,
      itemCount: contentItems.length,
      structuralProblemCount,
      exactDuplicateCount,
      nearDuplicateCount: nearDuplicates.length,
      nearDuplicateExamples: nearDuplicates.slice(0, 5).map((p) => ({
        aIndex: p.aIndex + 1,
        bIndex: p.bIndex + 1,
        similarity: p.similarity,
      })),
      citations,
      mcq,
      forbiddenHits,
      contradictionScan,
      recheck,
      usage,
      recheckUsage,
      evaluation,
      adventureTitle: draft?.title ?? null,
      sourceSegments: (draft?.sourceSegments ?? []).map((s) => ({ id: s.id, label: s.label, text: s.text })),
      items: itemsDetail,
    };
    allResults.push(result);
    saveBudgetLedger(ledgerPath, gate);

    console.log(
      `[Z7] ${material.id} selesai: state=${jobState} error=${errorCode ?? "-"} soal=${result.itemCount} waktu=${formatSeconds(durationMs)} token=${usage.totalTokens} call=${usage.calls} hasil=${evaluation.autoStatus}`
    );
    console.log(`     Ledger kumulatif: ${gate.totalAdventureRuns}/${args.maxAdventureRuns} run, ${gate.totalApiCalls}/${args.maxApiCalls} panggilan API.`);
    if (evaluation.findings.length > 0) {
      console.log(`     Temuan: ${evaluation.findings.join(" | ")}`);
    }
  }

  const finishedAt = new Date();
  const report: Z7RunReport = {
    meta: {
      runId,
      label: args.label,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      model: modelName,
      promptVersion: PROMPT_VERSION,
      nodeVersion: process.version,
      database: usePglite ? "PGlite (terisolasi di memori)" : "PostgreSQL uji terpisah",
      maxTotalTokens: args.maxTotalTokens,
      budgetStopped,
      totalGenerationTokens,
      totalRecheckTokens,
      totalGenerationWallMs,
      maxApiCalls: args.maxApiCalls,
      maxAdventureRuns: args.maxAdventureRuns,
      minIntervalMs: args.minIntervalMs,
      ledgerPath,
      budgetStats: gate.stats(),
    },
    materials: allResults,
  };

  for (const path of writeReportFiles(args.outDir, report)) {
    console.log(`[Z7] Artefak: ${path}`);
  }

  return budgetStopped ? 2 : 0;
}

const isDirectRun =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectRun) {
  main()
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error("Z7 runner gagal fatal:", (error as Error).message || (error as Error).name);
      process.exit(1);
    });
}
