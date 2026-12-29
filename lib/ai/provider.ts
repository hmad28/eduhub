// lib/ai/provider.ts
// Satu pintu ke penyedia AI untuk petualangan: JSON terstruktur, tanpa retry tersembunyi.
import type { GenerationConfig, Schema } from "@google/generative-ai";
import { parseAIJson } from "@/lib/exam/ai-json";
import { createGeminiClient, MODEL_CONFIG } from "@/lib/gemini";
import { fakeGenerator } from "./fake";

export type AiStage = "outline" | "content" | "verify";

export interface AiRequest {
  stage: AiStage;
  system: string;
  prompt: string;
  schema: Schema;
  maxOutputTokens: number;
  thinkingBudget: number;
}

export type AiGenerator = (request: AiRequest) => Promise<unknown>;

export interface AiUsageEvent {
  stage: AiStage;
  model: string;
  latencyMs: number;
  promptTokens: number;
  outputTokens: number;
  otherTokens: number;
  totalTokens: number;
  ok: boolean;
  errorCode?: string;
}

export type GeminiClientLike = Pick<ReturnType<typeof createGeminiClient>, "getGenerativeModel">;

export interface GeminiGeneratorOptions {
  onUsage?: (event: AiUsageEvent) => void;
  getClient?: () => GeminiClientLike;
}

export class ProviderError extends Error {}

const TIMEOUT_MS = 50_000;

export function createGeminiGenerator(options: GeminiGeneratorOptions = {}): AiGenerator {
  const getClient = options.getClient ?? createGeminiClient;
  return async (request) => {
    const modelName = process.env.EDUHUB_GEMINI_MODEL || MODEL_CONFIG.soalGenerator.model;
    const startedAt = Date.now();
    let promptTokens = 0;
    let outputTokens = 0;
    let totalTokens = 0;
    const reportUsage = (ok: boolean, errorCode?: string) => {
      options.onUsage?.({
        stage: request.stage,
        model: modelName,
        latencyMs: Date.now() - startedAt,
        promptTokens,
        outputTokens,
        otherTokens: Math.max(0, totalTokens - promptTokens - outputTokens),
        totalTokens,
        ok,
        ...(errorCode ? { errorCode } : {}),
      });
    };

    try {
      const model = getClient().getGenerativeModel(
        {
          model: modelName,
          systemInstruction: request.system,
          generationConfig: {
            temperature: request.stage === "verify" ? 0 : 0.6,
            maxOutputTokens: request.maxOutputTokens + request.thinkingBudget,
            responseMimeType: "application/json",
            responseSchema: request.schema,
            thinkingConfig: { thinkingBudget: request.thinkingBudget },
          } as GenerationConfig,
        },
        { timeout: TIMEOUT_MS }
      );
      const result = await model.generateContent(request.prompt);
      const usage = result.response.usageMetadata;
      promptTokens = usage?.promptTokenCount ?? 0;
      outputTokens = usage?.candidatesTokenCount ?? 0;
      totalTokens = usage?.totalTokenCount ?? promptTokens + outputTokens;
      const parsed = parseAIJson(result.response.text());
      reportUsage(true);
      return parsed;
    } catch (error) {
      const status = (error as { status?: number }).status;
      const code = `${request.stage}:${status ?? (error as Error).name}`;
      reportUsage(false, code);
      throw new ProviderError(code);
    }
  };
}

const geminiGenerator: AiGenerator = createGeminiGenerator();

/** Generator tiruan hanya untuk pengembangan lokal; tidak pernah aktif di produksi. */
export function getAiGenerator(): AiGenerator {
  if (process.env.NODE_ENV !== "production" && process.env.EDUHUB_FAKE_AI === "1") {
    return fakeGenerator;
  }
  return geminiGenerator;
}
