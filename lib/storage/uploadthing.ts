// lib/storage/uploadthing.ts
// Wrapper server-side UploadThing (Q13) untuk file materi & media EduHub.
import { UTApi, UTFile } from "uploadthing/server";
import type { StoredFileSummary } from "@/types/eduhub";
import {
  STORAGE_LIMITS,
  StorageError,
  clampSignedUrlTtl,
  isUploadThingConfigured,
  isValidStorageKey,
  normalizeStorageKeys,
  sanitizeUploadFileName,
} from "./config";

let utapiInstance: UTApi | null = null;

function getUtApi(): UTApi {
  if (!isUploadThingConfigured()) {
    throw new StorageError(
      "UNCONFIGURED",
      "UPLOADTHING_TOKEN belum diatur di environment server."
    );
  }
  if (!utapiInstance) {
    utapiInstance = new UTApi();
  }
  return utapiInstance;
}

export function isPrivateAclEnabled(
  env: Record<string, string | undefined> = process.env
): boolean {
  return env.UPLOADTHING_PRIVATE_ACL?.trim().toLowerCase() === "true";
}

/**
 * Mengunggah dokumen materi belajar yang sudah lolos validasi magic-bytes & ekstraksi.
 * Mengembalikan null bila UPLOADTHING_TOKEN belum dikonfigurasi (aman untuk CI/dev offline).
 */
export async function uploadStudyMaterialFile(
  file: File
): Promise<StoredFileSummary | null> {
  if (!isUploadThingConfigured()) {
    return null;
  }
  if (file.size <= 0 || file.size > STORAGE_LIMITS.maxMaterialBytes) {
    throw new StorageError(
      "INVALID_FILE",
      "Ukuran file materi melebihi batas 10MB atau kosong."
    );
  }

  const bytes = await file.arrayBuffer();
  const safeName = sanitizeUploadFileName(file.name);
  const mimeType = file.type || "application/octet-stream";
  const utFile = new UTFile([bytes], safeName, { type: mimeType });

  const result = await getUtApi().uploadFiles(utFile, {
    contentDisposition: "attachment",
    ...(isPrivateAclEnabled() ? { acl: "private" as const } : {}),
  });

  if (result.error || !result.data) {
    throw new StorageError(
      "UPLOAD_FAILED",
      result.error?.message || "Gagal mengunggah file materi ke UploadThing."
    );
  }

  return {
    key: result.data.key,
    size: result.data.size,
    mimeType: result.data.type || mimeType,
  };
}

/**
 * Menghapus file di UploadThing secara aman (mengabaikan key kosong/tidak valid).
 * Dipakai saat menghapus materi, mengganti avatar, atau rollback kegagalan insert DB.
 */
export async function deleteStoredFiles(
  keys: ReadonlyArray<string | null | undefined>
): Promise<{ deletedCount: number; skipped: boolean }> {
  const validKeys = normalizeStorageKeys(keys);
  if (validKeys.length === 0 || !isUploadThingConfigured()) {
    return { deletedCount: 0, skipped: true };
  }

  const res = await getUtApi().deleteFiles(validKeys);
  if (!res.success) {
    throw new StorageError("DELETE_FAILED", "Gagal menghapus file di UploadThing.");
  }
  return { deletedCount: res.deletedCount, skipped: false };
}

/**
 * Membuat URL akses sementara (signed URL) untuk file milik pengguna yang sudah diverifikasi kepemilikannya di DB.
 * Jangan pernah memanggil fungsi ini tanpa cek auth + kepemilikan DB terlebih dahulu.
 */
export async function createSignedFileAccessUrl(
  storageKey: string,
  expiresInSeconds?: number
): Promise<string> {
  if (!isValidStorageKey(storageKey)) {
    throw new StorageError("INVALID_KEY", "Storage key tidak valid.");
  }
  const ttlSec = clampSignedUrlTtl(expiresInSeconds);
  const { ufsUrl } = await getUtApi().generateSignedURL(storageKey, {
    expiresIn: ttlSec,
  });
  return ufsUrl;
}
