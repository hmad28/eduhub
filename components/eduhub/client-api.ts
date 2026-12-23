"use client";

import type {
  ApiResponse,
  MaterialListItem,
  RewardsSummaryDTO,
  SupportedLocale,
  UserPreferencesDTO,
} from "@/types/eduhub";

export const PREFERENCES_STORAGE_KEY = "eduhub.preferences.local";

export const DEFAULT_PREFERENCES: UserPreferencesDTO = {
  locale: "id",
  timezone: "Asia/Jakarta",
  reducedMotion: false,
  soundEnabled: false,
};

export type FetchResult<T> =
  | { status: "ready"; data: T }
  | { status: "unavailable"; message: string }
  | { status: "error"; message: string };

export type SavePreferencesResult =
  | { status: "saved"; data: UserPreferencesDTO }
  | { status: "local_only"; data: UserPreferencesDTO; message: string }
  | { status: "error"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSupportedLocale(value: unknown): value is SupportedLocale {
  return value === "id" || value === "en";
}

function isValidPreferencesShape(value: unknown): value is UserPreferencesDTO {
  return (
    isRecord(value) &&
    isSupportedLocale(value.locale) &&
    typeof value.timezone === "string" &&
    value.timezone.trim().length > 0 &&
    typeof value.reducedMotion === "boolean" &&
    typeof value.soundEnabled === "boolean"
  );
}

function isValidRewardsShape(value: unknown): value is RewardsSummaryDTO {
  return (
    isRecord(value) &&
    typeof value.totalXp === "number" &&
    typeof value.currentStreakDays === "number" &&
    typeof value.longestStreakDays === "number" &&
    typeof value.activeToday === "boolean" &&
    typeof value.timezone === "string" &&
    Array.isArray(value.recentEntries)
  );
}

function isValidMaterialItem(value: unknown): value is MaterialListItem {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.fileName === "string" &&
    typeof value.charCount === "number" &&
    typeof value.createdAt === "string"
  );
}

function extractApiErrorMessage(payload: unknown, fallback: string): string {
  if (
    isRecord(payload) &&
    isRecord(payload.error) &&
    typeof payload.error.message === "string" &&
    payload.error.message.trim().length > 0
  ) {
    return payload.error.message;
  }
  return fallback;
}

async function readJsonSafely(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export function applyReducedMotionToDocument(enabled: boolean): void {
  if (typeof document === "undefined") return;
  if (enabled) {
    document.documentElement.dataset.reducedMotion = "true";
  } else {
    document.documentElement.dataset.reducedMotion = "false";
  }
}

export function readLocalPreferences(): UserPreferencesDTO {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed: unknown = JSON.parse(raw);
    if (isValidPreferencesShape(parsed)) {
      return parsed;
    }
    return DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function writeLocalPreferences(preferences: UserPreferencesDTO): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify(preferences),
    );
  } catch {
    // Ignore storage quota or private-mode restrictions safely.
  }
}

export async function fetchRewardsSummary(
  signal?: AbortSignal,
): Promise<FetchResult<RewardsSummaryDTO>> {
  try {
    const response = await fetch("/api/me/rewards", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });

    if (response.status === 404) {
      return {
        status: "unavailable",
        message:
          "Sinkronisasi XP dan streak akan aktif saat layanan profil server tersedia.",
      };
    }

    const payload = (await readJsonSafely(response)) as
      | ApiResponse<RewardsSummaryDTO>
      | null;

    if (!response.ok) {
      return {
        status: "error",
        message: extractApiErrorMessage(
          payload,
          "Ringkasan XP dan streak belum berhasil dimuat.",
        ),
      };
    }

    if (payload && "data" in payload && isValidRewardsShape(payload.data)) {
      return { status: "ready", data: payload.data };
    }

    return {
      status: "error",
      message: "Format data XP dan streak dari server tidak sesuai.",
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { status: "error", message: "Permintaan dibatalkan." };
    }
    return {
      status: "error",
      message: "Tidak dapat terhubung ke server untuk memuat ringkasan belajar.",
    };
  }
}

export async function fetchUserPreferences(
  signal?: AbortSignal,
): Promise<FetchResult<UserPreferencesDTO>> {
  try {
    const response = await fetch("/api/me/preferences", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });

    if (response.status === 404) {
      return {
        status: "unavailable",
        message:
          "Preferensi saat ini tersimpan di browser ini sambil menunggu sinkronisasi profil server.",
      };
    }

    const payload = (await readJsonSafely(response)) as
      | ApiResponse<UserPreferencesDTO>
      | null;

    if (!response.ok) {
      return {
        status: "error",
        message: extractApiErrorMessage(
          payload,
          "Preferensi belajar belum berhasil dimuat dari server.",
        ),
      };
    }

    if (payload && "data" in payload && isValidPreferencesShape(payload.data)) {
      return { status: "ready", data: payload.data };
    }

    return {
      status: "error",
      message: "Format preferensi dari server tidak sesuai.",
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { status: "error", message: "Permintaan dibatalkan." };
    }
    return {
      status: "error",
      message: "Tidak dapat terhubung ke server untuk memuat preferensi.",
    };
  }
}

export async function saveUserPreferences(
  preferences: UserPreferencesDTO,
): Promise<SavePreferencesResult> {
  writeLocalPreferences(preferences);
  applyReducedMotionToDocument(preferences.reducedMotion);

  try {
    const response = await fetch("/api/me/preferences", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(preferences),
    });

    if (response.status === 404) {
      return {
        status: "local_only",
        data: preferences,
        message:
          "Preferensi disimpan sementara di browser ini sambil menunggu sinkronisasi profil server.",
      };
    }

    const payload = (await readJsonSafely(response)) as
      | ApiResponse<UserPreferencesDTO>
      | null;

    if (!response.ok) {
      return {
        status: "error",
        message: extractApiErrorMessage(
          payload,
          "Preferensi tersimpan lokal, namun gagal disinkronkan ke server.",
        ),
      };
    }

    if (payload && "data" in payload && isValidPreferencesShape(payload.data)) {
      writeLocalPreferences(payload.data);
      applyReducedMotionToDocument(payload.data.reducedMotion);
      return { status: "saved", data: payload.data };
    }

    return { status: "saved", data: preferences };
  } catch {
    return {
      status: "error",
      message:
        "Preferensi disimpan lokal, tetapi koneksi ke server sedang bermasalah.",
    };
  }
}

export async function fetchMaterialsList(
  signal?: AbortSignal,
): Promise<FetchResult<MaterialListItem[]>> {
  try {
    const response = await fetch("/api/materials?limit=50", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });

    const payload = (await readJsonSafely(response)) as
      | ApiResponse<MaterialListItem[]>
      | null;

    if (!response.ok) {
      return {
        status: "error",
        message: extractApiErrorMessage(
          payload,
          "Daftar materi pribadi belum berhasil dimuat.",
        ),
      };
    }

    if (
      payload &&
      "data" in payload &&
      Array.isArray(payload.data) &&
      payload.data.every(isValidMaterialItem)
    ) {
      return { status: "ready", data: payload.data };
    }

    return {
      status: "error",
      message: "Format daftar materi dari server tidak sesuai.",
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return { status: "error", message: "Permintaan dibatalkan." };
    }
    return {
      status: "error",
      message: "Tidak dapat terhubung ke server untuk memuat daftar materi.",
    };
  }
}

export async function deleteMaterialById(
  id: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const response = await fetch(`/api/materials/${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "same-origin",
    });

    const payload = (await readJsonSafely(response)) as
      | ApiResponse<{ id: string }>
      | null;

    if (!response.ok) {
      return {
        ok: false,
        message: extractApiErrorMessage(
          payload,
          "Materi gagal dihapus. Silakan coba lagi.",
        ),
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      message: "Koneksi terputus saat menghapus materi. Silakan coba lagi.",
    };
  }
}
