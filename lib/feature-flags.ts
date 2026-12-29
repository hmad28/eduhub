// lib/feature-flags.ts
// Saklar fitur dan batas kuota AI sisi server (H2).

export interface GenerationQuotaConfig {
  maxPerUserDay: number;
  maxGlobalDay: number;
  /** Per tamu, dan untuk semua tamu digabung. */
  maxPerGuestDay: number;
  maxGuestDay: number;
}

export interface JobRunnerConfig {
  maxBatchSize: number;
  leaseDurationSec: number;
  maxAttempts: number;
}

const DEFAULT_MAX_PER_USER_DAY = 5;
const DEFAULT_MAX_GLOBAL_DAY = 100;
const DEFAULT_MAX_PER_GUEST_DAY = 2;
const DEFAULT_MAX_GUEST_DAY = 30;

function parseFlag(raw: string | undefined, defaultValue: boolean): boolean {
  if (raw === undefined) return defaultValue;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "true" || normalized === "1" || normalized === "yes") return true;
  if (normalized === "false" || normalized === "0" || normalized === "no") return false;
  return defaultValue;
}

function parseBoundedInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const parsed = Number(raw.trim());
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) return fallback;
  return Math.max(min, Math.min(parsed, max));
}

export function isGenerationEnabled(
  env: Record<string, string | undefined> = process.env
): boolean {
  return parseFlag(env.EDUHUB_GENERATION_ENABLED, true);
}

export function isTeacherModeEnabled(
  env: Record<string, string | undefined> = process.env
): boolean {
  return parseFlag(env.EDUHUB_TEACHER_MODE_ENABLED, true);
}

export function getGenerationQuotas(
  env: Record<string, string | undefined> = process.env
): GenerationQuotaConfig {
  return {
    maxPerUserDay: parseBoundedInt(
      env.EDUHUB_GEN_MAX_PER_USER_DAY,
      DEFAULT_MAX_PER_USER_DAY,
      1,
      100
    ),
    maxGlobalDay: parseBoundedInt(
      env.EDUHUB_GEN_MAX_GLOBAL_DAY,
      DEFAULT_MAX_GLOBAL_DAY,
      1,
      10_000
    ),
    maxPerGuestDay: parseBoundedInt(env.EDUHUB_GEN_MAX_PER_GUEST_DAY, DEFAULT_MAX_PER_GUEST_DAY, 1, 100),
    maxGuestDay: parseBoundedInt(env.EDUHUB_GEN_MAX_GUEST_DAY, DEFAULT_MAX_GUEST_DAY, 0, 10_000),
  };
}

export function getJobRunnerConfig(
  env: Record<string, string | undefined> = process.env
): JobRunnerConfig {
  return {
    maxBatchSize: parseBoundedInt(env.EDUHUB_JOB_BATCH_SIZE, 3, 1, 10),
    leaseDurationSec: parseBoundedInt(env.EDUHUB_JOB_LEASE_SEC, 90, 30, 300),
    maxAttempts: parseBoundedInt(env.EDUHUB_JOB_MAX_ATTEMPTS, 3, 1, 5),
  };
}

export function isGoogleLoginConfigured(
  env: Record<string, string | undefined> = process.env
): boolean {
  return Boolean(env.AUTH_GOOGLE_ID?.trim() && env.AUTH_GOOGLE_SECRET?.trim());
}
