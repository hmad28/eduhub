import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import type { AiGenerator } from "../lib/ai/provider.ts";

export type BudgetLimitKind = "api-calls" | "adventure-runs" | "tokens";

export class BudgetExceededError extends Error {
  readonly kind: BudgetLimitKind;

  constructor(kind: BudgetLimitKind, message: string) {
    super(message);
    this.name = "BudgetExceededError";
    this.kind = kind;
  }
}

export interface Z7BudgetLimits {
  maxApiCalls: number;
  maxAdventureRuns: number;
  maxTotalTokens: number | null;
  estTokensPerAdventure: number;
  minIntervalMs: number;
  betweenMaterialsMs: number;
}

export interface Z7BudgetLedgerData {
  version: 1;
  apiCalls: number;
  adventureRuns: number;
  totalTokens: number;
  updatedAt: string;
}

export interface Z7BudgetGateOptions {
  limits: Z7BudgetLimits;
  initial?: { apiCalls?: number; adventureRuns?: number; totalTokens?: number };
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  onBeforeCall?: (gate: Z7BudgetGate) => void;
}

const defaultSleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export class Z7BudgetGate {
  private readonly baseApiCalls: number;
  private readonly baseAdventureRuns: number;
  private readonly baseTokens: number;
  private sessionApiCalls = 0;
  private sessionAdventureRuns = 0;
  private sessionTokens = 0;
  private nextAllowedAt = 0;
  private readonly opts: Z7BudgetGateOptions;
  private readonly now: () => number;
  private readonly sleepFn: (ms: number) => Promise<void>;
  private readonly onBeforeCall?: (gate: Z7BudgetGate) => void;

  constructor(opts: Z7BudgetGateOptions) {
    this.opts = opts;
    const { limits } = opts;
    if (limits.maxApiCalls < 1 || !Number.isInteger(limits.maxApiCalls)) {
      throw new Error("maxApiCalls harus bilangan bulat >= 1.");
    }
    if (limits.maxAdventureRuns < 1 || !Number.isInteger(limits.maxAdventureRuns)) {
      throw new Error("maxAdventureRuns harus bilangan bulat >= 1.");
    }
    if (limits.minIntervalMs < 4_000) {
      throw new Error("minIntervalMs minimal 4000 ms (<=15 RPM sesuai batas Hammad).");
    }
    if (limits.betweenMaterialsMs < 0 || limits.estTokensPerAdventure < 0) {
      throw new Error("betweenMaterialsMs dan estTokensPerAdventure tidak boleh negatif.");
    }
    if (limits.maxTotalTokens !== null && (!Number.isFinite(limits.maxTotalTokens) || limits.maxTotalTokens <= 0)) {
      throw new Error("maxTotalTokens harus null atau angka positif.");
    }

    this.baseApiCalls = opts.initial?.apiCalls ?? 0;
    this.baseAdventureRuns = opts.initial?.adventureRuns ?? 0;
    this.baseTokens = opts.initial?.totalTokens ?? 0;
    for (const v of [this.baseApiCalls, this.baseAdventureRuns, this.baseTokens]) {
      if (!Number.isFinite(v) || v < 0) throw new Error("Nilai awal anggaran tidak valid (harus >= 0).");
    }
    this.now = opts.now ?? Date.now;
    this.sleepFn = opts.sleep ?? defaultSleep;
    this.onBeforeCall = opts.onBeforeCall;
  }

  get totalApiCalls(): number {
    return this.baseApiCalls + this.sessionApiCalls;
  }

  get totalAdventureRuns(): number {
    return this.baseAdventureRuns + this.sessionAdventureRuns;
  }

  get totalTokens(): number {
    return this.baseTokens + this.sessionTokens;
  }

  stats() {
    return {
      sessionApiCalls: this.sessionApiCalls,
      sessionAdventureRuns: this.sessionAdventureRuns,
      sessionTokens: this.sessionTokens,
      cumulativeApiCalls: this.totalApiCalls,
      cumulativeAdventureRuns: this.totalAdventureRuns,
      cumulativeTokens: this.totalTokens,
      maxApiCalls: this.opts.limits.maxApiCalls,
      maxAdventureRuns: this.opts.limits.maxAdventureRuns,
      maxTotalTokens: this.opts.limits.maxTotalTokens,
    };
  }

  assertCanStartAdventure(): void {
    if (this.totalApiCalls >= this.opts.limits.maxApiCalls) {
      throw new BudgetExceededError(
        "api-calls",
        `batas panggilan API tercapai: sudah ${this.totalApiCalls} panggilan, batas ${this.opts.limits.maxApiCalls}`
      );
    }
    if (this.totalAdventureRuns + 1 > this.opts.limits.maxAdventureRuns) {
      throw new BudgetExceededError(
        "adventure-runs",
        `batas run petualangan tercapai: sudah ${this.totalAdventureRuns} run, batas ${this.opts.limits.maxAdventureRuns}`
      );
    }
    if (
      this.opts.limits.maxTotalTokens !== null &&
      this.totalTokens + this.opts.limits.estTokensPerAdventure > this.opts.limits.maxTotalTokens
    ) {
      throw new BudgetExceededError(
        "tokens",
        `batas token tercapai: terpakai ${this.totalTokens} + cadangan ${this.opts.limits.estTokensPerAdventure} > batas ${this.opts.limits.maxTotalTokens}`
      );
    }
  }

  noteAdventureStarted(): void {
    this.sessionAdventureRuns += 1;
  }

  noteTokens(tokens: number): void {
    this.sessionTokens += Math.max(0, tokens);
  }

  wrapGenerator(inner: AiGenerator): AiGenerator {
    return async (request) => {
      if (this.totalApiCalls + 1 > this.opts.limits.maxApiCalls) {
        throw new BudgetExceededError(
          "api-calls",
          `batas panggilan API tercapai: sudah ${this.totalApiCalls} panggilan, batas ${this.opts.limits.maxApiCalls}`
        );
      }
      if (this.opts.limits.maxTotalTokens !== null && this.totalTokens >= this.opts.limits.maxTotalTokens) {
        throw new BudgetExceededError(
          "tokens",
          `batas token tercapai: terpakai ${this.totalTokens} >= batas ${this.opts.limits.maxTotalTokens}`
        );
      }

      const waitMs = Math.max(0, this.nextAllowedAt - this.now());
      if (waitMs > 0) await this.sleepFn(waitMs);
      const startedAt = this.now();
      this.nextAllowedAt = startedAt + this.opts.limits.minIntervalMs;
      this.sessionApiCalls += 1;
      this.onBeforeCall?.(this);
      return inner(request);
    };
  }

  async pauseBetweenMaterials(): Promise<void> {
    if (this.opts.limits.betweenMaterialsMs > 0) {
      await this.sleepFn(this.opts.limits.betweenMaterialsMs);
    }
  }
}

export function loadBudgetLedger(filePath: string): Z7BudgetLedgerData {
  if (!existsSync(filePath)) {
    return { version: 1, apiCalls: 0, adventureRuns: 0, totalTokens: 0, updatedAt: new Date().toISOString() };
  }
  const parsed = JSON.parse(readFileSync(filePath, "utf8")) as Partial<Z7BudgetLedgerData>;
  if (
    parsed.version !== 1 ||
    typeof parsed.apiCalls !== "number" ||
    typeof parsed.adventureRuns !== "number" ||
    typeof parsed.totalTokens !== "number" ||
    !Number.isFinite(parsed.apiCalls) ||
    !Number.isFinite(parsed.adventureRuns) ||
    !Number.isFinite(parsed.totalTokens) ||
    parsed.apiCalls < 0 ||
    parsed.adventureRuns < 0 ||
    parsed.totalTokens < 0
  ) {
    throw new Error(`Isi ledger anggaran tidak valid di ${filePath}; periksa manual (tidak di-reset otomatis).`);
  }
  return {
    version: 1,
    apiCalls: parsed.apiCalls,
    adventureRuns: parsed.adventureRuns,
    totalTokens: parsed.totalTokens,
    updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
  };
}

export function saveBudgetLedger(filePath: string, gate: Z7BudgetGate): void {
  const target = resolve(filePath);
  mkdirSync(dirname(target), { recursive: true });
  const data: Z7BudgetLedgerData = {
    version: 1,
    apiCalls: gate.totalApiCalls,
    adventureRuns: gate.totalAdventureRuns,
    totalTokens: gate.totalTokens,
    updatedAt: new Date().toISOString(),
  };
  const tmp = `${target}.tmp`;
  writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
  renameSync(tmp, target);
}
