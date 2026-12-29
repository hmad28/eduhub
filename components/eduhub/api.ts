"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { clientT } from "@/lib/i18n/client";
import type { ActivateAdventureResponseDTO, ApiResponse } from "@/types/eduhub";

export class ApiFailure extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const OFFLINE = "Nggak bisa terhubung ke server. Cek internetmu, lalu coba lagi.";

/** Panggilan API EduHub: mengembalikan `data`, atau melempar ApiFailure dengan pesan siap tampil. */
export async function api<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; signal?: AbortSignal } = {}
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? "GET",
      credentials: "same-origin",
      cache: "no-store",
      signal: options.signal,
      ...(options.body === undefined
        ? {}
        : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(options.body) }),
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiFailure(0, OFFLINE);
  }
  return unwrap<T>(response);
}

async function unwrap<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | { error: string }
    | null;
  if (response.ok && payload && "data" in payload) return payload.data;
  const error = payload && "error" in payload ? payload.error : null;
  // Rute lama (/api/upload) mengirim `error` sebagai teks biasa.
  const message = typeof error === "string" ? error : error?.message;
  throw new ApiFailure(response.status, message || "Ada gangguan di server. Coba lagi sebentar lagi.");
}

export async function uploadMaterial(file: File): Promise<{ materialId: string; fileName: string }> {
  const body = new FormData();
  body.append("file", file);
  let response: Response;
  try {
    response = await fetch("/api/upload", { method: "POST", body });
  } catch {
    throw new ApiFailure(0, OFFLINE);
  }
  return unwrap(response);
}

export const newRequestId = () => crypto.randomUUID();

export const failureMessage = (error: unknown) =>
  clientT(error instanceof ApiFailure ? error.message : OFFLINE);

export const activateAdventure = (adventureId: string, versionId: string, expectedRevision: number) =>
  api<ActivateAdventureResponseDTO>(`/adventures/${adventureId}/activate`, {
    method: "POST",
    body: { versionId, expectedRevision, requestId: newRequestId() },
  });

// Tautan ke pekerjaan yang sedang disusun, supaya bisa dibuka lagi kalau halamannya telanjur ditutup.
const ACTIVE_JOB_KEY = "eduhub.activeJob";

export function rememberActiveJob(href: string): void {
  try {
    localStorage.setItem(ACTIVE_JOB_KEY, href);
  } catch {
    // Penyimpanan browser bisa dimatikan; alur utama tetap jalan tanpa ini.
  }
}

export function forgetActiveJob(): void {
  try {
    localStorage.removeItem(ACTIVE_JOB_KEY);
  } catch {
    // Sama seperti di atas.
  }
}

export function activeJobHref(): string | null {
  try {
    const href = localStorage.getItem(ACTIVE_JOB_KEY);
    return href?.startsWith("/learn/generations/") ? href : null;
  } catch {
    return null;
  }
}

/**
 * Daftar yang sering dibuka ulang. Isinya langsung tampil dari kunjungan sebelumnya, lalu disegarkan diam-diam.
 * Yang disalin ke formulir (draf, kelas guru, sesi latihan) sengaja tidak ikut, supaya tidak mengedit data basi.
 */
const REUSABLE = /^\/(learning-contexts$|me\/(rewards|exams|energy)$|materials\?|classes$|adventures$|leaderboard\?|admin\/overview\?)/;
const seen = new Map<string, unknown>();

/** Dipanggil saat masuk akun, supaya data akun sebelumnya di tab yang sama tidak pernah tampil. */
export const forgetSeenData = () => seen.clear();

const fromSeen = <T,>(path: string | null): T | null => (path === null ? null : ((seen.get(path) as T | undefined) ?? null));

const neverChanges = () => () => {};

interface ApiState<T> {
  path: string | null;
  data: T | null;
  error: string | null;
}

/**
 * Ambil data saat komponen tampil. `path` null berarti belum perlu mengambil apa-apa.
 * `keepPrevious` menahan data lama sampai data untuk `path` baru datang.
 */
export function useApi<T>(path: string | null, { keepPrevious = false } = {}) {
  const [state, setState] = useState<ApiState<T>>({ path: null, data: null, error: null });
  // Nilai server selalu kosong, jadi HTML awal dan hidrasi pasti cocok.
  const remembered = useSyncExternalStore(neverChanges, () => fromSeen<T>(path), () => null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (path === null) return;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then((data) => {
        if (REUSABLE.test(path)) seen.set(path, data);
        setState({ path, data, error: null });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        seen.delete(path);
        setState({ path, data: null, error: failureMessage(error) });
      });
    return () => controller.abort();
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const mutate = useCallback(
    (update: (data: T) => T) => {
      if (path !== null) seen.delete(path);
      setState((s) => (s.data === null ? s : { ...s, data: update(s.data) }));
    },
    [path]
  );
  const current = state.path === path || (keepPrevious && state.data !== null) ? state : { data: remembered, error: null };
  return {
    data: current.data,
    error: current.error,
    loading: path !== null && current.data === null && current.error === null,
    reload,
    mutate,
  };
}
