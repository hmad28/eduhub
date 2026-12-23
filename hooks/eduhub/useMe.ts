"use client";

import { useCallback, useEffect, useState } from "react";
import type { MaterialListItem, RewardsSummaryDTO, UserPreferencesDTO } from "@/types/eduhub";

export interface ApiResult<T> {
  data: T | null;
  error: string | null;
  status: number;
}

async function parseJson<T>(res: Response): Promise<ApiResult<T>> {
  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }
  if (res.ok) {
    const data = (payload as { data?: T } | null)?.data ?? null;
    return { data, error: null, status: res.status };
  }
  const err = payload as { error?: { message?: string } } | null;
  return { data: null, error: err?.error?.message ?? `Request gagal (${res.status})`, status: res.status };
}

async function safeFetchJson<T>(input: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(input, init);
    return await parseJson<T>(res);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return { data: null, error: "Permintaan dibatalkan.", status: 0 };
    }
    return { data: null, error: "Gagal terhubung ke server.", status: 0 };
  }
}

export async function fetchPreferences(signal?: AbortSignal): Promise<ApiResult<UserPreferencesDTO>> {
  return safeFetchJson<UserPreferencesDTO>("/api/me/preferences", { method: "GET", cache: "no-store", signal });
}

export async function patchPreferences(
  patch: Partial<UserPreferencesDTO>,
  signal?: AbortSignal
): Promise<ApiResult<UserPreferencesDTO>> {
  return safeFetchJson<UserPreferencesDTO>("/api/me/preferences", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
    signal,
  });
}

export async function fetchRewards(signal?: AbortSignal): Promise<ApiResult<RewardsSummaryDTO>> {
  return safeFetchJson<RewardsSummaryDTO>("/api/me/rewards", { method: "GET", cache: "no-store", signal });
}

export async function fetchMyMaterials(limit = 20, signal?: AbortSignal): Promise<ApiResult<MaterialListItem[]>> {
  const params = new URLSearchParams({ limit: String(limit) });
  return safeFetchJson<MaterialListItem[]>(`/api/materials?${params.toString()}`, { method: "GET", cache: "no-store", signal });
}

export function useMe() {
  const [preferences, setPreferences] = useState<UserPreferencesDTO | null>(null);
  const [rewards, setRewards] = useState<RewardsSummaryDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!signal?.aborted) setError(null);
    const [prefRes, rewardRes] = await Promise.all([fetchPreferences(signal), fetchRewards(signal)]);
    if (signal?.aborted) return { preferences: null, rewards: null, error: "Permintaan dibatalkan." };
    if (prefRes.data) setPreferences(prefRes.data);
    if (rewardRes.data) setRewards(rewardRes.data);
    const err = prefRes.error ?? rewardRes.error;
    setError(err);
    setLoading(false);
    return { preferences: prefRes.data, rewards: rewardRes.data, error: err };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      await refresh(controller.signal);
    };
    void run();
    return () => {
      controller.abort();
    };
  }, [refresh]);

  const savePreferences = useCallback(async (patch: Partial<UserPreferencesDTO>) => {
    const res = await patchPreferences(patch);
    if (res.data) setPreferences(res.data);
    return res;
  }, []);

  return { preferences, rewards, loading, error, refresh, savePreferences };
}
