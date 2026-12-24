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

export class ProviderError extends Error {}

const TIMEOUT_MS = 50_000;

const geminiGenerator: AiGenerator = async (request) => {
  try {
    const model = createGeminiClient().getGenerativeModel(
      {
        model: process.env.EDUHUB_GEMINI_MODEL || MODEL_CONFIG.soalGenerator.model,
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
    return parseAIJson(result.response.text());
  } catch (error) {
    // Pesan mentah penyedia bisa memuat potongan prompt, jadi yang dicatat hanya jenisnya.
    const status = (error as { status?: number }).status;
    throw new ProviderError(`${request.stage}:${status ?? (error as Error).name}`);
  }
};

/** Generator tiruan hanya untuk pengembangan lokal; tidak pernah aktif di produksi. */
export function getAiGenerator(): AiGenerator {
  if (process.env.NODE_ENV !== "production" && process.env.EDUHUB_FAKE_AI === "1") {
    return fakeGenerator;
  }
  return geminiGenerator;
}
