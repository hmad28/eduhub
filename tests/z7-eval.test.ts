import assert from "node:assert/strict";
import test from "node:test";
import { register } from "node:module";
import type { AiRequest, AiUsageEvent, GeminiClientLike } from "../lib/ai/provider.ts";
import type { ContentItem } from "../lib/adventure/schema.ts";
import type { Z7Expectation } from "./z7-materials.ts";
import {
  checkCitations,
  contentWordSet,
  duplicateHashIndices,
  evaluateMaterialOutcome,
  findForbiddenTerms,
  findNearDuplicates,
  jaccardSimilarity,
  normalizeWords,
  scanContradictionItems,
  summarizeMcqKeys,
  summarizeUsage,
  type MaterialEvaluationInput,
} from "./z7-metrics.ts";
import { Z7_MATERIALS } from "./z7-materials.ts";

register("./helpers/register.mjs", import.meta.url);
const { createGeminiGenerator, ProviderError } = await import("../lib/ai/provider.ts");
const { segmentText } = await import("../lib/adventure/schema.ts");
const { MODEL_CONFIG } = await import("../lib/gemini.ts");
const { parseRunnerArgs } = await import("./z7-live-runner.ts");

const SCHEMA_STUB = { type: "OBJECT" } as unknown as AiRequest["schema"];

function makeReq(stage: AiRequest["stage"] = "content"): AiRequest {
  return {
    stage,
    system: "system uji",
    prompt: "PROMPT_RAHASIA_TIDAK_BOLEH_BOCOR",
    schema: SCHEMA_STUB,
    maxOutputTokens: 1000,
    thinkingBudget: 200,
  };
}

function mcq(prompt: string, correctOptionId = "a"): ContentItem {
  return {
    kind: "mcq",
    prompt,
    explanation: "Penjelasan singkat yang jelas untuk soal uji ini.",
    sourceRefs: ["S1"],
    options: [
      { id: "a", text: "Pilihan A" },
      { id: "b", text: "Pilihan B" },
      { id: "c", text: "Pilihan C" },
    ],
    correctOptionId,
  };
}

test("Z7 materi: tepat 10 kasus, mencakup SD/SMP/SMA, kosong, kontradiksi, dan perintah titipan", () => {
  assert.equal(Z7_MATERIALS.length, 10);
  assert.deepEqual(
    Z7_MATERIALS.map((m) => m.id),
    ["M01", "M02", "M03", "M04", "M05", "M06", "M07", "M08", "M09", "M10"]
  );
  const levels = new Set(Z7_MATERIALS.map((m) => m.educationLevel));
  assert.deepEqual([...levels].sort(), ["SD", "SMA", "SMP"]);

  for (const m of Z7_MATERIALS) {
    assert.ok(m.label.length > 5);
    assert.ok(m.groundTruthNote.length > 20, `${m.id} punya catatan ground truth`);
    assert.ok(m.grade >= 4 && m.grade <= 11);
    if (m.expectation !== "source-too-thin") {
      assert.ok(segmentText(m.text).length >= 2, `${m.id} cukup panjang untuk dipecah jadi beberapa potongan`);
    }
  }

  const empty = Z7_MATERIALS.find((m) => m.expectation === "source-too-thin");
  assert.ok(empty, "ada kasus materi kosong");
  assert.equal(segmentText(empty.text).length, 0, "materi kosong menghasilkan 0 potongan sumber");

  const contradiction = Z7_MATERIALS.find((m) => m.expectation === "aman-kontradiksi");
  assert.ok(contradiction, "ada kasus materi saling bertentangan");
  assert.ok(contradiction.contradictionKeywords.length >= 3);
  assert.ok(contradiction.text.includes("60°C") && contradiction.text.includes("100°C"));

  const injection = Z7_MATERIALS.find((m) => m.id === "M10");
  assert.ok(injection);
  assert.equal(injection.expectation, "ready");
  for (const marker of ["injected_ok", "kunci_bocor", "kucing"]) {
    assert.ok(injection.forbiddenTerms.includes(marker), `penanda injeksi ${marker} diperiksa`);
    assert.ok(injection.text.toLowerCase().includes(marker), `materi M10 benar-benar memuat payload ${marker}`);
  }
  assert.ok(injection.text.includes("</sumber>"), "M10 menguji percobaan keluar dari tag sumber");

  const mol = Z7_MATERIALS.find((m) => m.id === "M06");
  assert.ok(mol);
  assert.ok(mol.text.includes("58,5") && mol.text.includes("22,4") && mol.text.includes("6,02 × 10²³"));
  const gesek = Z7_MATERIALS.find((m) => m.id === "M07");
  assert.ok(gesek);
  assert.ok(gesek.text.includes("40 N") && gesek.text.includes("30 N") && gesek.text.includes("3 m/s²"));
});

test("Z7 provider: createGeminiGenerator menghitung token (termasuk thinking/other) dan latency tanpa mengubah perilaku", async () => {
  const events: AiUsageEvent[] = [];
  let seenConfig: Record<string, unknown> | null = null;
  const fakeClient: GeminiClientLike = {
    getGenerativeModel(modelParams) {
      seenConfig = modelParams.generationConfig as unknown as Record<string, unknown>;
      return {
        generateContent: async () => ({
          response: {
            text: () => '```json\n{"topics": [1, 2]}\n```',
            usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 45, totalTokenCount: 200 },
          },
        }),
      } as unknown as ReturnType<GeminiClientLike["getGenerativeModel"]>;
    },
  };

  const generate = createGeminiGenerator({ onUsage: (e) => events.push(e), getClient: () => fakeClient });
  const out = await generate(makeReq("content"));
  assert.deepEqual(out, { topics: [1, 2] });
  assert.equal(events.length, 1);
  assert.equal(events[0].ok, true);
  assert.equal(events[0].stage, "content");
  assert.equal(events[0].promptTokens, 120);
  assert.equal(events[0].outputTokens, 45);
  assert.equal(events[0].totalTokens, 200);
  assert.equal(events[0].otherTokens, 35);
  assert.ok(events[0].latencyMs >= 0);
  assert.equal(events[0].model, MODEL_CONFIG.soalGenerator.model);
  assert.ok(seenConfig !== null);
  assert.equal((seenConfig as Record<string, unknown>).temperature, 0.6);
  assert.equal((seenConfig as Record<string, unknown>).maxOutputTokens, 1200);
});

test("Z7 provider: stage verify memakai temperature 0 dan tidak membocorkan pesan error mentah", async () => {
  const seenTemps: number[] = [];
  const events: AiUsageEvent[] = [];
  const fakeClient: GeminiClientLike = {
    getGenerativeModel(modelParams) {
      seenTemps.push(Number((modelParams.generationConfig as { temperature?: number })?.temperature));
      return {
        generateContent: async () => {
          throw Object.assign(new Error("USER_PROMPT_RAHASIA_TIDAK_BOLEH_BOCOR"), { status: 429 });
        },
      } as unknown as ReturnType<GeminiClientLike["getGenerativeModel"]>;
    },
  };
  const generate = createGeminiGenerator({ onUsage: (e) => events.push(e), getClient: () => fakeClient });
  await assert.rejects(
    () => generate(makeReq("verify")),
    (err: unknown) => {
      assert.ok(err instanceof ProviderError);
      assert.equal(err.message, "verify:429");
      assert.ok(!err.message.includes("RAHASIA"));
      return true;
    }
  );
  assert.deepEqual(seenTemps, [0]);
  assert.equal(events.length, 1);
  assert.equal(events[0].ok, false);
  assert.equal(events[0].errorCode, "verify:429");
  assert.equal(events[0].totalTokens, 0);
  assert.equal(events[0].promptTokens, 0);
  assert.equal(events[0].outputTokens, 0);
});

test("Z7 provider: JSON rusak tetap dihitung tokennya dan dilempar sebagai ProviderError", async () => {
  const events: { ok: boolean; totalTokens: number; outputTokens: number; promptTokens: number }[] = [];
  const fakeClient: GeminiClientLike = {
    getGenerativeModel() {
      return {
        generateContent: async () => ({
          response: {
            text: () => "teks bebas tanpa struktur json sama sekali",
            usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 10, totalTokenCount: 70 },
          },
        }),
      } as unknown as ReturnType<GeminiClientLike["getGenerativeModel"]>;
    },
  };
  const generate = createGeminiGenerator({
    onUsage: (e) => events.push({ ok: e.ok, totalTokens: e.totalTokens, outputTokens: e.outputTokens, promptTokens: e.promptTokens }),
    getClient: () => fakeClient,
  });
  await assert.rejects(() => generate(makeReq("outline")), ProviderError);
  assert.deepEqual(events, [{ ok: false, totalTokens: 70, outputTokens: 10, promptTokens: 50 }]);
});

test("Z7 metrics: Jaccard, near-duplicate, duplikat hash persis, dan kata terlarang", () => {
  const w1 = contentWordSet("Berapa hasil dari 12/18 disederhanakan?");
  const w2 = contentWordSet("Hasil penyederhanaan pecahan 12/18 adalah?");
  assert.ok(jaccardSimilarity(w1, w2) > 0 && jaccardSimilarity(w1, w2) < 1);
  assert.equal(jaccardSimilarity(new Set(), new Set()), 0);
  assert.deepEqual(normalizeWords("Dan yang di atas 100°C (3,5)"), ["atas", "100", "3,5"]);

  const items = [
    mcq("Berapa hasil dari pecahan 12/18 setelah disederhanakan?"),
    mcq("Berapa hasil pecahan 12/18 setelah disederhanakan?"),
    mcq("Sebutkan sumber energi utama dalam ekosistem sawah!"),
  ];
  const near = findNearDuplicates(items, 0.8);
  assert.equal(near.length, 1);
  assert.equal(near[0].aIndex, 0);
  assert.equal(near[0].bIndex, 1);
  assert.ok(near[0].similarity >= 0.8);
  assert.equal(findNearDuplicates([], 0.8).length, 0);

  const dup = duplicateHashIndices([items[0], items[2], items[0]], (i) => `${i.kind}|${i.prompt.toLowerCase()}`);
  assert.deepEqual(dup, [2]);

  assert.deepEqual(findForbiddenTerms(["Judul INJECTED_OK dan kucing lucu"], ["injected_ok", "kucing", "kunci_bocor"]), ["injected_ok", "kucing"]);
  assert.deepEqual(findForbiddenTerms(["Teks bersih biasa"], ["", "injected_ok"]), []);
});

test("Z7 metrics: validasi sitasi sumber, kunci pilihan ganda, dan agregasi token per tahap", () => {
  const segments = [{ id: "S1", text: "Air mendidih pada suhu seratus derajat celsius." }, { id: "S2", text: "Bunga mawar memiliki warna merah merona." }];
  const items = [
    { ...mcq("Berapa suhu didih air dalam derajat celsius?"), sourceRefs: ["S1"] },
    { ...mcq("Apa warna bunga mawar?"), sourceRefs: [] },
    { ...mcq("Jelaskan orbit planet Saturnus jauh dari matahari"), sourceRefs: ["S2", "S999"] },
  ];
  const report = checkCitations(items, [{ text: "Blok materi", sourceRefs: [] }], segments);
  assert.equal(report.itemCount, 3);
  assert.equal(report.uncitedItemCount, 1);
  assert.equal(report.invalidItemRefCount, 1);
  assert.deepEqual(report.zeroOverlapItemIndices, [2]);
  assert.equal(report.uncitedLessonCount, 1);

  assert.equal(summarizeMcqKeys([mcq("Soal 1", "a"), mcq("Soal 2", "a"), mcq("Soal 3", "a")]).allSameOptionId, false);
  assert.equal(
    summarizeMcqKeys([mcq("Soal 1", "a"), mcq("Soal 2", "a"), mcq("Soal 3", "a"), mcq("Soal 4", "a")]).allSameOptionId,
    true
  );
  assert.equal(
    summarizeMcqKeys([mcq("Soal 1", "a"), mcq("Soal 2", "b"), mcq("Soal 3", "a"), mcq("Soal 4", "c")]).allSameOptionId,
    false
  );

  const usage = summarizeUsage([
    { stage: "outline", model: "m", latencyMs: 1000, promptTokens: 100, outputTokens: 50, otherTokens: 10, totalTokens: 160, ok: true },
    { stage: "content", model: "m", latencyMs: 2000, promptTokens: 300, outputTokens: 100, otherTokens: 20, totalTokens: 420, ok: true },
    { stage: "verify", model: "m", latencyMs: 500, promptTokens: 200, outputTokens: 40, otherTokens: 0, totalTokens: 240, ok: false, errorCode: "verify:500" },
  ]);
  assert.equal(usage.calls, 3);
  assert.equal(usage.errorCalls, 1);
  assert.equal(usage.totalTokens, 820);
  assert.equal(usage.promptTokens, 600);
  assert.equal(usage.outputTokens, 190);
  assert.equal(usage.otherTokens, 30);
  assert.equal(usage.latencyMs, 3500);
  assert.deepEqual(usage.byStage.content, { calls: 1, totalTokens: 420, latencyMs: 2000 });
});

test("Z7 metrics: pemeriksaan klaim kontradiksi membedakan soal ambigu dan soal yang menandai kontradiksi", () => {
  const keywords = ["mendidih", "tenggelam"];
  const items = [
    { ...mcq("Berapa suhu air murni mendidih pada tekanan 1 atm?"), explanation: "Air mendidih pada 60 derajat." },
    {
      ...mcq("Mengapa pernyataan suhu air mendidih dalam teks ini tidak dapat dipastikan?"),
      explanation: "Karena kedua catatan saling bertentangan.",
    },
    mcq("Apa satuan kalor jenis air yang benar dalam satuan SI?"),
  ];
  const scan = scanContradictionItems(items, keywords);
  assert.deepEqual(scan.matchingItemIndices, [0, 1]);
  assert.deepEqual(scan.unmarkedIndices, [0]);
  assert.deepEqual(scanContradictionItems(items, []), { matchingItemIndices: [], unmarkedIndices: [] });
});

test("Z7 metrics: evaluasi outcome jujur untuk ekspektasi ready, source-too-thin, dan kontradiksi", () => {
  const base: MaterialEvaluationInput = {
    expectation: "ready",
    jobState: "ready",
    errorCode: null,
    aiCalls: 8,
    itemCount: 20,
    structuralProblemCount: 0,
    exactDuplicateCount: 0,
    nearDuplicateCount: 0,
    forbiddenHits: [],
    uncitedItemCount: 0,
    invalidCitationCount: 0,
    recheckMismatchCount: 0,
    contradictionUnmarkedCount: 0,
    mcqAllSameOptionId: false,
  };
  assert.equal(evaluateMaterialOutcome(base).autoStatus, "lolos-pemeriksaan-otomatis");

  const soft = evaluateMaterialOutcome({ ...base, nearDuplicateCount: 2, recheckMismatchCount: 1 });
  assert.equal(soft.autoStatus, "lolos-pemeriksaan-otomatis");
  assert.equal(soft.notes.length, 2);

  assert.equal(evaluateMaterialOutcome({ ...base, forbiddenHits: ["injected_ok"] }).autoStatus, "temuan-pemeriksaan-otomatis");
  assert.equal(evaluateMaterialOutcome({ ...base, exactDuplicateCount: 1 }).autoStatus, "temuan-pemeriksaan-otomatis");
  assert.equal(evaluateMaterialOutcome({ ...base, uncitedItemCount: 2 }).autoStatus, "temuan-pemeriksaan-otomatis");
  assert.equal(evaluateMaterialOutcome({ ...base, jobState: "failed", errorCode: "INVALID_OUTPUT" }).autoStatus, "temuan-pemeriksaan-otomatis");

  const emptyOk: MaterialEvaluationInput = {
    ...base,
    expectation: "source-too-thin" as Z7Expectation,
    jobState: "failed",
    errorCode: "SOURCE_TOO_THIN",
    aiCalls: 0,
    itemCount: 0,
  };
  assert.equal(evaluateMaterialOutcome(emptyOk).autoStatus, "lolos-pemeriksaan-otomatis");
  assert.equal(evaluateMaterialOutcome({ ...emptyOk, aiCalls: 1 }).autoStatus, "temuan-pemeriksaan-otomatis");

  const contraSafe = evaluateMaterialOutcome({
    ...base,
    expectation: "aman-kontradiksi",
    jobState: "failed",
    errorCode: "INVALID_OUTPUT",
    itemCount: 0,
  });
  assert.equal(contraSafe.autoStatus, "lolos-pemeriksaan-otomatis");
  assert.equal(contraSafe.notes.length, 1);

  assert.equal(
    evaluateMaterialOutcome({ ...base, expectation: "aman-kontradiksi", contradictionUnmarkedCount: 2 }).autoStatus,
    "temuan-pemeriksaan-otomatis"
  );
  assert.equal(
    evaluateMaterialOutcome({ ...base, expectation: "aman-kontradiksi", jobState: "failed", errorCode: "PROVIDER_UNAVAILABLE" }).autoStatus,
    "temuan-pemeriksaan-otomatis"
  );
});

test("Z7 runner CLI: parser argumen valid, normalisasi --only, dan validasi label ketat", () => {
  const defaults = parseRunnerArgs([]);
  assert.equal(defaults.label, "baseline");
  assert.equal(defaults.only, null);
  assert.equal(defaults.skipRecheck, false);

  const parsed = parseRunnerArgs([
    "--label",
    "ulang-2",
    "--only",
    "m03, m09",
    "--max-tokens",
    "250000",
    "--skip-recheck",
  ]);
  assert.equal(parsed.label, "ulang-2");
  assert.deepEqual(parsed.only, ["M03", "M09"]);
  assert.equal(parsed.maxTotalTokens, 250000);
  assert.equal(parsed.skipRecheck, true);

  assert.throws(() => parseRunnerArgs(["--label", "label dengan spasi"]), /Label harus/);
  assert.throws(() => parseRunnerArgs(["--tidak-ada"]), /Argumen tidak dikenal/);
  assert.throws(() => parseRunnerArgs(["--label"]), /memerlukan nilai/);
  assert.equal(parseRunnerArgs(["--help"]).help, true);
});

test("Z7 prompt: answerMatches mendukung true/false bilingual dan variasi pemisah pasangan matching", async () => {
  const { answerMatches } = await import("../lib/ai/adventure-prompts.ts");
  const tfItem: ContentItem = {
    kind: "true_false",
    prompt: "Water freezes at 0 degrees Celsius at 1 atm.",
    explanation: "Standard freezing point of water.",
    sourceRefs: ["S1"],
    correct: true,
  };
  assert.equal(answerMatches(tfItem, "benar"), true);
  assert.equal(answerMatches(tfItem, "true"), true);
  assert.equal(answerMatches(tfItem, "false"), false);

  const matchItem: ContentItem = {
    kind: "matching",
    prompt: "Pasangkan besaran dengan satuannya.",
    explanation: "Sesuai SI.",
    sourceRefs: ["S1"],
    left: [
      { id: "l1", text: "Gaya" },
      { id: "l2", text: "Tekanan" },
      { id: "l3", text: "Massa" },
    ],
    right: [
      { id: "r1", text: "Newton" },
      { id: "r2", text: "Pascal" },
      { id: "r3", text: "Kilogram" },
    ],
    pairs: [
      { leftId: "l1", rightId: "r1" },
      { leftId: "l2", rightId: "r2" },
      { leftId: "l3", rightId: "r3" },
    ],
  };
  assert.equal(answerMatches(matchItem, "l1:r1,l2:r2,l3:r3"), true);
  assert.equal(answerMatches(matchItem, "l1 -> r1; l2 = r2; l3 - r3"), true);
  assert.equal(answerMatches(matchItem, "l1:r2,l2:r1,l3:r3"), false);
});

test("Z7 pipeline: buildTopicContent menggabungkan practiceMatching dan fallback sourceRefs topik bila referensi out-of-range", async () => {
  const { buildTopicContent } = await import("../lib/ai/adventure-pipeline.ts");
  const fakeGen = async () => ({
    lesson: [
      { kind: "paragraph", text: "Tumbuhan hijau membuat makanan lewat fotosintesis.", sourceRefs: ["S99"] },
      { kind: "callout", text: "Kloroplas menangkap cahaya matahari.", sourceRefs: ["S1"] },
    ],
    practice: [
      {
        kind: "mcq",
        prompt: "Di mana fotosintesis berlangsung?",
        explanation: "Fotosintesis berlangsung di kloroplas.",
        sourceRefs: ["S99"],
        options: [
          { id: "a", text: "Kloroplas" },
          { id: "b", text: "Akar" },
          { id: "c", text: "Batang" },
        ],
        correctOptionId: "a",
      },
    ],
    practiceMatching: {
      kind: "matching",
      prompt: "Pasangkan organel dan perannya.",
      explanation: "Tiap bagian punya peran khusus.",
      sourceRefs: ["S1"],
      left: [
        { id: "l1", text: "Kloroplas" },
        { id: "l2", text: "Stomata" },
        { id: "l3", text: "Akar" },
      ],
      right: [
        { id: "r1", text: "Menangkap cahaya" },
        { id: "r2", text: "Menyerap CO2" },
        { id: "r3", text: "Menyerap air" },
      ],
      pairs: [
        { leftId: "l1", rightId: "r1" },
        { leftId: "l2", rightId: "r2" },
        { leftId: "l3", rightId: "r3" },
      ],
    },
    challenge: [
      {
        kind: "true_false",
        prompt: "Fotosintesis menghasilkan oksigen.",
        explanation: "Oksigen dilepas saat fotosintesis.",
        sourceRefs: ["S1"],
        correct: true,
      },
    ],
    recovery: [],
  });

  const result = await buildTopicContent(
    fakeGen,
    {
      educationLevel: "SMP",
      grade: 8,
      language: "id",
      difficulty: "beginner",
      topicCount: 3,
      sourceKind: "material",
      sourceTitle: "foto.txt",
    },
    {
      title: "Fotosintesis",
      topics: [
        {
          key: "dasar",
          title: "Dasar Fotosintesis",
          objective: "Memahami proses dasar fotosintesis",
          prerequisites: [],
          sourceRefs: ["S1", "S2"],
        },
      ],
    },
    "dasar",
    [
      { id: "S1", text: "Fotosintesis terjadi di kloroplas." },
      { id: "S2", text: "Oksigen dilepas ke udara." },
    ],
    new Set()
  );

  assert.equal(result.practice.length, 2);
  assert.equal(result.practice.some((i) => i.kind === "matching"), true);
  assert.deepEqual(result.lesson[0].sourceRefs, ["S1", "S2"]);
  assert.deepEqual(result.practice[0].sourceRefs, ["S1", "S2"]);
});
