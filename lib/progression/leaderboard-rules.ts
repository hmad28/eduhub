// lib/progression/leaderboard-rules.ts
// Aturan papan peringkat murni: minggu berjalan, nama panggilan, dan potongan daftar.
import type { LeaderboardRowDTO } from "../../types/eduhub.ts";
import { shiftIsoDay } from "./rewards.ts";

export const TOP_SIZE = 10;

/** Senin pada minggu yang memuat hari ini. */
export function weekStartOf(isoDay: string): string {
  const weekday = new Date(`${isoDay}T00:00:00Z`).getUTCDay();
  return shiftIsoDay(isoDay, -((weekday + 6) % 7));
}

/** Kata pertama saja, supaya nama lengkap murid tidak pernah tampil. */
export function nicknameOf(name: string | null): string {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  return first && !first.includes("@") ? first.slice(0, 16) : "Penjelajah";
}

export function avatarOf(userId: string): number {
  let hash = 0;
  for (const ch of userId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % 12;
}

export function sliceBoard(
  rows: LeaderboardRowDTO[]
): { top: LeaderboardRowDTO[]; around: LeaderboardRowDTO[]; me: LeaderboardRowDTO | null; xpToNext: number | null } {
  const top = rows.slice(0, TOP_SIZE);
  const index = rows.findIndex((r) => r.isMe);
  if (index === -1) return { top, around: [], me: null, xpToNext: null };
  const ahead = rows.slice(0, index).reverse().find((r) => r.xp > rows[index].xp);
  return {
    top,
    around: index < TOP_SIZE ? [] : rows.slice(Math.max(TOP_SIZE, index - 1), index + 2),
    me: rows[index],
    xpToNext: ahead ? ahead.xp - rows[index].xp : null,
  };
}
