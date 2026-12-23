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

export async function fetchPreferences(): Promise<ApiResult<UserPreferencesDTO>> {
  const res = await fetch("/api/me/preferences", { method: "GET", cache: "no-store" });
  return parseJson<UserPreferencesDTO>(res);
}

export async function patchPreferences(
  patch: Partial<UserPreferencesDTO>
): Promise<ApiResult<UserPreferencesDTO>> {
  const res = await fetch("/api/me/preferences", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  return parseJson<UserPreferencesDTO>(res);
}

export async function fetchRewards(): Promise<ApiResult<RewardsSummaryDTO>> {
  const res = await fetch("/api/me/rewards", { method: "GET", cache: "no-store" });
  return parseJson<RewardsSummaryDTO>(res);
}

export async function fetchMyMaterials(limit = 20): Promise<ApiResult<MaterialListItem[]>> {
  const params = new URLSearchParams({ limit: String(limit) });
  const res = await fetch(`/api/materials?${params.toString()}`, { method: "GET", cache: "no-store" });
  return parseJson<MaterialListItem[]>(res);
}

export function useMe() {
  const [preferences, setPreferences] = useState<UserPreferencesDTO | null>(null);
  const [rewards, setRewards] = useState<RewardsSummaryDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [prefRes, rewardRes] = await Promise.all([fetchPreferences(), fetchRewards()]);
    if (prefRes.data) setPreferences(prefRes.data);
    if (rewardRes.data) setRewards(rewardRes.data);
    const err = prefRes.error ?? rewardRes.error;
    setError(err);
    setLoading(false);
    return { preferences: prefRes.data, rewards: rewardRes.data, error: err };
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const result = await refresh();
      if (!active) return;
      void result;
    })();
    return () => {
      active = false;
    };
  }, [refresh]);

  const savePreferences = useCallback(async (patch: Partial<UserPreferencesDTO>) => {
    const res = await patchPreferences(patch);
    if (res.data) setPreferences(res.data);
    return res;
  }, []);

  return { preferences, rewards, loading, error, refresh, savePreferences };
}
