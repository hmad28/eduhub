import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { register } from "node:module";
import type { AiRequest, AiUsageEvent, GeminiClientLike } from "../lib/ai/provider.ts";
import type { ContentItem } from "../lib/adventure/schema.ts";
import {
  BudgetExceededError,
  Z7BudgetGate,
  loadBudgetLedger,
  saveBudgetLedger,
  type Z7BudgetLimits,
} from "./z7-budget.ts";
import type { Z7MaterialResult, Z7RunReport } from "./z7-live-runner.ts";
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
const { parseRunnerArgs, mergeZ7Reports } = await import("./z7-live-runner.ts");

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

  const english = Z7_MATERIALS.filter((m) => m.language === "en");
  assert.deepEqual(english.map((m) => m.id), ["M04", "M06"], "tepat 2 materi berbahasa Inggris sesuai arahan Hammad");
  assert.ok(Z7_MATERIALS.filter((m) => m.language === "id").length === 8);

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

  const speedEn = Z7_MATERIALS.find((m) => m.id === "M04");
  assert.ok(speedEn);
  assert.equal(speedEn.language, "en");
  assert.equal(speedEn.educationLevel, "SMP");
  assert.ok(speedEn.text.includes("3.6 km/h") && speedEn.text.includes("45 km/h") && speedEn.text.includes("-5 m/s²"));

  const mol = Z7_MATERIALS.find((m) => m.id === "M06");
  assert.ok(mol);
  assert.equal(mol.language, "en");
  assert.equal(mol.educationLevel, "SMA");
  assert.ok(mol.text.includes("58.5") && mol.text.includes("22.4") && mol.text.includes("6.02 × 10^23"));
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

test("Z7 runner CLI: batas anggaran default Hammad, parser --only, --merge, dan guard RPM ketat", () => {
  const defaults = parseRunnerArgs([]);
  assert.equal(defaults.label, "baseline");
  assert.equal(defaults.only, null);
  assert.equal(defaults.skipRecheck, true, "cek buta tambahan mati secara default agar hemat kuota panggilan API");
  assert.equal(defaults.maxAdventureRuns, 15);
  assert.equal(defaults.maxApiCalls, 90);
  assert.equal(defaults.minIntervalMs, 5000);
  assert.equal(defaults.maxTotalTokens, null);

  const parsed = parseRunnerArgs([
    "--label",
    "ulang-2",
    "--only",
    "m03, m09",
    "--max-tokens",
    "250000",
    "--max-calls",
    "100",
    "--recheck",
  ]);
  assert.equal(parsed.label, "ulang-2");
  assert.deepEqual(parsed.only, ["M03", "M09"]);
  assert.equal(parsed.maxTotalTokens, 250000);
  assert.equal(parsed.maxApiCalls, 100);
  assert.equal(parsed.skipRecheck, false);

  const mergeDefaultLabel = parseRunnerArgs(["--merge", "baseline,ulang-1"]);
  assert.equal(mergeDefaultLabel.label, "final");
  assert.deepEqual(mergeDefaultLabel.merge, ["baseline", "ulang-1"]);

  assert.throws(() => parseRunnerArgs(["--min-interval-ms", "2000"]), /minimal 4000/);
  assert.throws(() => parseRunnerArgs(["--min-interval-ms", "3999"]), /minimal 4000/);
  assert.throws(() => parseRunnerArgs(["--max-calls", "0"]), /max-calls/);
  assert.throws(() => parseRunnerArgs(["--max-runs", "0"]), /max-runs/);
  assert.throws(() => parseRunnerArgs(["--only", "M99"]), /Materi Z7 tidak dikenal/);
  assert.throws(() => parseRunnerArgs(["--merge", "baseline", "--label", "baseline"]), /tidak boleh sama/);
  assert.throws(() => parseRunnerArgs(["--label", "label dengan spasi"]), /Label harus/);
  assert.throws(() => parseRunnerArgs(["--tidak-ada"]), /Argumen tidak dikenal/);
  assert.throws(() => parseRunnerArgs(["--label"]), /memerlukan nilai/);
  assert.equal(parseRunnerArgs(["--help"]).help, true);
});

function budgetLimits(overrides: Partial<Z7BudgetLimits> = {}): Z7BudgetLimits {
  return {
    maxApiCalls: 90,
    maxAdventureRuns: 15,
    maxTotalTokens: null,
    estTokensPerAdventure: 30_000,
    minIntervalMs: 5_000,
    betweenMaterialsMs: 5_000,
    ...overrides,
  };
}

test("Z7 budget gate: membatasi jumlah panggilan API (termasuk panggilan gagal) dan memaksa jeda RPM", async () => {
  let clock = 1_000;
  const sleeps: number[] = [];
  const starts: number[] = [];
  const gate = new Z7BudgetGate({
    limits: budgetLimits({ maxApiCalls: 3, minIntervalMs: 5_000, betweenMaterialsMs: 5_000 }),
    now: () => clock,
    sleep: async (ms) => {
      sleeps.push(ms);
      clock += ms;
    },
  });

  const inner = async (req: AiRequest) => {
    starts.push(clock);
    if (req.prompt === "gagal-429") {
      clock += 500;
      throw Object.assign(new Error("rate limited"), { status: 429 });
    }
    clock += 1_000;
    return { ok: true };
  };
  const generate = gate.wrapGenerator(inner);

  await generate(makeReq("outline"));
  await assert.rejects(
    () => generate({ ...makeReq("content"), prompt: "gagal-429" }),
    /rate limited/
  );
  await generate(makeReq("verify"));

  assert.equal(gate.stats().sessionApiCalls, 3, "panggilan yang 429 juga dihitung sebagai percobaan API");
  assert.equal(starts.length, 3);
  assert.ok(starts[1] - starts[0] >= 5_000, `panggilan 1->2 berjarak ${starts[1] - starts[0]} ms`);
  assert.ok(starts[2] - starts[1] >= 5_000, `panggilan 2->3 berjarak ${starts[2] - starts[1]} ms`);
  assert.deepEqual(sleeps.slice(0, 2), [4_000, 4_500]);

  await assert.rejects(
    () => generate(makeReq("outline")),
    (err: unknown) => {
      assert.ok(err instanceof BudgetExceededError);
      assert.equal(err.kind, "api-calls");
      return true;
    }
  );
  assert.equal(starts.length, 3, "panggilan ke-4 ditahan di gerbang sebelum menyentuh Gemini");
  assert.throws(
    () => gate.assertCanStartAdventure(),
    (err: unknown) => err instanceof BudgetExceededError && err.kind === "api-calls"
  );

  const beforePause = sleeps.length;
  await gate.pauseBetweenMaterials();
  assert.equal(sleeps.length, beforePause + 1);
  assert.equal(sleeps[sleeps.length - 1], 5_000);

  assert.throws(
    () => new Z7BudgetGate({ limits: budgetLimits({ minIntervalMs: 3_999 }) }),
    /minimal 4000 ms/
  );
});

test("Z7 budget gate: batas run petualangan, batas token, dan ledger kumulatif antar-run", async () => {
  const dir = mkdtempSync(join(tmpdir(), "z7-ledger-"));
  try {
    const ledgerFile = join(dir, "nested", "ledger.json");
    const fresh = loadBudgetLedger(ledgerFile);
    assert.deepEqual([fresh.apiCalls, fresh.adventureRuns, fresh.totalTokens], [0, 0, 0]);

    const gate1 = new Z7BudgetGate({
      limits: budgetLimits({ maxApiCalls: 20, maxAdventureRuns: 2, maxTotalTokens: 5_000, estTokensPerAdventure: 2_000 }),
      initial: fresh,
    });
    gate1.assertCanStartAdventure();
    gate1.noteAdventureStarted();
    gate1.noteTokens(1_500);
    await gate1.wrapGenerator(async () => ({ ok: 1 }))(makeReq());
    saveBudgetLedger(ledgerFile, gate1);

    const gate2 = new Z7BudgetGate({
      limits: budgetLimits({ maxApiCalls: 20, maxAdventureRuns: 2, maxTotalTokens: 5_000, estTokensPerAdventure: 2_000 }),
      initial: loadBudgetLedger(ledgerFile),
    });
    assert.equal(gate2.totalAdventureRuns, 1);
    assert.equal(gate2.totalApiCalls, 1);
    assert.equal(gate2.totalTokens, 1_500);

    gate2.assertCanStartAdventure();
    gate2.noteAdventureStarted();
    assert.throws(
      () => gate2.assertCanStartAdventure(),
      (err: unknown) => err instanceof BudgetExceededError && err.kind === "adventure-runs"
    );

    const tightTokenGate = new Z7BudgetGate({
      limits: budgetLimits({ maxTotalTokens: 5_000, estTokensPerAdventure: 2_000 }),
      initial: { totalTokens: 3_500 },
    });
    assert.throws(
      () => tightTokenGate.assertCanStartAdventure(),
      (err: unknown) => err instanceof BudgetExceededError && err.kind === "tokens"
    );

    const midTokenGate = new Z7BudgetGate({
      limits: budgetLimits({ maxTotalTokens: 1_000, minIntervalMs: 4_000 }),
      initial: { totalTokens: 1_000 },
    });
    await assert.rejects(
      () => midTokenGate.wrapGenerator(async () => ({}))(makeReq()),
      (err: unknown) => err instanceof BudgetExceededError && err.kind === "tokens"
    );

    saveBudgetLedger(ledgerFile, gate2);
    const persisted = JSON.parse(readFileSync(ledgerFile, "utf8")) as { apiCalls: number; adventureRuns: number; totalTokens: number };
    assert.deepEqual(
      [persisted.apiCalls, persisted.adventureRuns, persisted.totalTokens],
      [1, 2, 1_500]
    );

    writeFileSync(ledgerFile, JSON.stringify({ version: 1, apiCalls: -5 }), "utf8");
    assert.throws(() => loadBudgetLedger(ledgerFile), /ledger anggaran tidak valid/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Z7 merge laporan: tabel akhir mengambil hasil terbaru per materi dan menjumlahkan seluruh riwayat biaya", () => {
  const makeMat = (
    id: string,
    jobState: string,
    errorCode: string | null,
    calls: number,
    tokens: number,
    promptVersion: string
  ): Z7MaterialResult => ({
    id,
    label: `Label ${id}`,
    category: "uji",
    educationLevel: "SMP",
    grade: 8,
    language: id === "M04" ? "en" : "id",
    expectation: id === "M08" ? "source-too-thin" : "ready",
    runLabel: "run",
    promptVersion,
    executed: true,
    skipReason: null,
    jobId: "job-1",
    jobState,
    errorCode,
    attempts: 1,
    durationMs: 10_000,
    recheckDurationMs: 0,
    topicCount: 3,
    lessonBlockCount: 6,
    poolCounts: { practice: 3, challenge: 3, recovery: 0 },
    itemCount: jobState === "ready" ? 6 : 0,
    structuralProblemCount: 0,
    exactDuplicateCount: 0,
    nearDuplicateCount: 0,
    nearDuplicateExamples: [],
    citations: null,
    mcq: { mcqCount: 3, distribution: { a: 1, b: 1, c: 1 }, allSameOptionId: false },
    forbiddenHits: [],
    contradictionScan: { matchingItemIndices: [], unmarkedIndices: [] },
    recheck: { checked: 0, matched: 0, mismatchedIndices: [], errorChunks: 0, skipped: true },
    usage: {
      calls,
      errorCalls: 0,
      promptTokens: tokens,
      outputTokens: 0,
      otherTokens: 0,
      totalTokens: tokens,
      latencyMs: 10_000,
      byStage: {
        outline: { calls: 1, totalTokens: 100, latencyMs: 100 },
        content: { calls: calls - 2, totalTokens: 100, latencyMs: 100 },
        verify: { calls: 1, totalTokens: 100, latencyMs: 100 },
      },
    },
    recheckUsage: {
      calls: 0,
      errorCalls: 0,
      promptTokens: 0,
      outputTokens: 0,
      otherTokens: 0,
      totalTokens: 0,
      latencyMs: 0,
      byStage: {
        outline: { calls: 0, totalTokens: 0, latencyMs: 0 },
        content: { calls: 0, totalTokens: 0, latencyMs: 0 },
        verify: { calls: 0, totalTokens: 0, latencyMs: 0 },
      },
    },
    evaluation: {
      autoStatus: errorCode ? "temuan-pemeriksaan-otomatis" : "lolos-pemeriksaan-otomatis",
      findings: errorCode ? [`error ${errorCode}`] : [],
      notes: [],
    },
    adventureTitle: jobState === "ready" ? "Judul Uji" : null,
    sourceSegments: [],
    items: [],
  });

  const makeReport = (
    label: string,
    startedAt: string,
    promptVersion: string,
    materials: Z7MaterialResult[]
  ): Z7RunReport => ({
    meta: {
      runId: label,
      label,
      startedAt,
      finishedAt: startedAt,
      model: "gemini-3.5-flash-lite",
      promptVersion,
      nodeVersion: "v22.17.1",
      database: "PGlite",
      maxTotalTokens: null,
      budgetStopped: false,
      totalGenerationTokens: materials.reduce((s, m) => s + m.usage.totalTokens, 0),
      totalRecheckTokens: 0,
      totalGenerationWallMs: materials.reduce((s, m) => s + m.durationMs, 0),
      maxApiCalls: 90,
      maxAdventureRuns: 15,
      minIntervalMs: 5000,
      ledgerPath: null,
    },
    materials,
  });

  const baseline = makeReport("baseline", "2026-12-29T01:00:00.000Z", "adv-1", [
    makeMat("M01", "ready", null, 6, 20_000, "adv-1"),
    makeMat("M04", "failed", "INVALID_OUTPUT", 12, 40_000, "adv-1"),
    makeMat("M08", "failed", "SOURCE_TOO_THIN", 0, 0, "adv-1"),
  ]);
  const fix = makeReport("ulang-1", "2026-12-29T02:00:00.000Z", "adv-2", [
    makeMat("M04", "ready", null, 6, 19_000, "adv-2"),
  ]);

  const merged = mergeZ7Reports([fix, baseline], "final");
  assert.deepEqual(merged.materials.map((m) => m.id), ["M01", "M04", "M08"]);
  const m04 = merged.materials.find((m) => m.id === "M04");
  assert.ok(m04);
  assert.equal(m04.jobState, "ready");
  assert.equal(m04.promptVersion, "adv-2");
  assert.equal(m04.history?.length, 2);
  assert.deepEqual(m04.history?.map((h) => h.label), ["baseline", "ulang-1"]);
  assert.deepEqual(m04.history?.map((h) => h.promptVersion), ["adv-1", "adv-2"]);

  assert.equal(merged.meta.cumulativeApiCalls, 6 + 12 + 0 + 6);
  assert.equal(merged.meta.cumulativeAdventureRuns, 4);
  assert.equal(merged.meta.cumulativeGenerationTokens, 20_000 + 40_000 + 19_000);
  assert.equal(merged.meta.totalGenerationTokens, 79_000);
  assert.deepEqual(merged.meta.mergedFrom, ["baseline", "ulang-1"]);
  assert.equal(baseline.materials[1].evaluation.notes.length, 0, "objek laporan sumber tidak dimutasi");
});
