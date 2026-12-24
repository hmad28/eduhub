"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiFailure, failureMessage } from "@/components/eduhub/api";
import { mergeLatest } from "@/lib/classroom/chat-rules";
import type { ClassChatDTO } from "@/types/eduhub";

const POLL_MS = 5000;

/** Isi grup chat, diperbarui berkala selama halamannya terlihat. */
export function useClassChat(classId: string) {
  const path = `/classes/${classId}/chat`;
  const [data, setData] = useState<ClassChatDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const lastRead = useRef<string | null>(null);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const latest = await api<ClassChatDTO>(path, { signal });
        setData((current) => mergeLatest(current, latest));
        setError(null);
        setOffline(false);
        const newest = latest.messages.at(-1)?.id ?? null;
        if (newest && newest !== lastRead.current) {
          await api(`${path}/read`, { method: "POST", signal });
          lastRead.current = newest;
        }
      } catch (failure) {
        if (signal?.aborted) return;
        // Dikeluarkan dari kelas: tutup isi chat. Gangguan sementara: biarkan pesan lama tetap terbaca.
        if (failure instanceof ApiFailure && failure.status === 404) setData(null);
        setError(failureMessage(failure));
        setOffline(true);
      }
    },
    [path]
  );

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") await refresh(controller.signal);
      if (!controller.signal.aborted) timer = setTimeout(tick, POLL_MS);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
    };
    void tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const loadOlder = useCallback(
    async (beforeId: string) => {
      const older = await api<ClassChatDTO>(`${path}?before=${beforeId}`);
      setData((current) =>
        current?.messages[0]?.id === beforeId
          ? { ...current, messages: [...older.messages, ...current.messages], hasOlder: older.hasOlder }
          : current
      );
    },
    [path]
  );

  return { path, data, error, offline, refresh, loadOlder, reload: () => void refresh() };
}
