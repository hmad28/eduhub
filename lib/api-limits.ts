// lib/api-limits.ts
import type { NextRequest } from "next/server";
import { isGenerationEnabled, isTeacherModeEnabled } from "@/lib/feature-flags";
import { limitCaller, type LIMITS } from "@/lib/rate-limit";
import { ServiceError } from "@/lib/service-error";

/** Rate limit lama memakai amplop UjianKu; di rute EduHub diubah ke amplop error standar. */
export async function enforceLimit(
  request: NextRequest,
  action: keyof typeof LIMITS,
  /** null memakai batas tamu, dihitung per IP. */
  userId: string | null
): Promise<void> {
  if (await limitCaller(request, action, userId)) {
    throw new ServiceError(429, "RATE_LIMITED", "Terlalu sering. Tunggu sebentar, lalu coba lagi.");
  }
}

export function requireGeneration(): void {
  if (!isGenerationEnabled()) {
    throw new ServiceError(503, "PROVIDER_UNAVAILABLE", "Pembuatan petualangan sedang dimatikan sementara.");
  }
}

export function requireTeacherMode(): void {
  if (!isTeacherModeEnabled()) {
    throw new ServiceError(503, "PROVIDER_UNAVAILABLE", "Studio guru sedang dimatikan sementara.");
  }
}
