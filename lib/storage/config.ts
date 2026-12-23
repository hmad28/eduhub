// lib/storage/config.ts
// Konstanta dan validator murni untuk penyimpanan UploadThing EduHub (Q13).

export const STORAGE_LIMITS = {
  maxMaterialBytes: 10 * 1024 * 1024, // 10 MB
  maxAvatarBytes: 2 * 1024 * 1024, // 2 MB
  maxSignedUrlTtlSec: 3600,
  defaultSignedUrlTtlSec: 300,
} as const;

export const ALLOWED_MATERIAL_MIMES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
] as const;

export const ALLOWED_AVATAR_MIMES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

const STORAGE_KEY_RE = /^[A-Za-z0-9._-]{8,256}$/;

export class StorageError extends Error {
  readonly code:
    | "UNCONFIGURED"
    | "INVALID_KEY"
    | "INVALID_FILE"
    | "UPLOAD_FAILED"
    | "DELETE_FAILED"
    | "SIGN_FAILED";

  constructor(code: StorageError["code"], message: string) {
    super(message);
    this.name = "StorageError";
    this.code = code;
  }
}

export function isValidStorageKey(value: unknown): value is string {
  return (
    typeof value === "string" &&
    STORAGE_KEY_RE.test(value) &&
    !value.includes("..")
  );
}

export function normalizeStorageKeys(
  keys: ReadonlyArray<string | null | undefined>
): string[] {
  const unique = new Set<string>();
  for (const key of keys) {
    if (isValidStorageKey(key)) {
      unique.add(key);
    }
  }
  return [...unique];
}

export function sanitizeUploadFileName(fileName: string, maxLen = 120): string {
  const cleaned = fileName
    .replace(/[\u0000-\u001f\u007f\\/]+/g, "_")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "file";
  return cleaned.slice(0, maxLen);
}

export function clampSignedUrlTtl(seconds?: number): number {
  if (typeof seconds !== "number" || !Number.isFinite(seconds)) {
    return STORAGE_LIMITS.defaultSignedUrlTtlSec;
  }
  return Math.max(30, Math.min(Math.floor(seconds), STORAGE_LIMITS.maxSignedUrlTtlSec));
}

export function isUploadThingConfigured(
  env: Record<string, string | undefined> = process.env
): boolean {
  return Boolean(env.UPLOADTHING_TOKEN?.trim());
}
