// lib/this-week.ts
// XP per hari dari Senin sampai Minggu. Tanpa I/O.
import { msg } from "@/lib/i18n/translate";
import type { RewardsSummaryDTO } from "@/types/eduhub";

const DAY_MS = 86_400_000;
const DAYS = [msg("Sen"), msg("Sel"), msg("Rab"), msg("Kam"), msg("Jum"), msg("Sab"), msg("Min")];

/** Tujuh hari Senin sampai Minggu menurut zona waktu murid, lengkap dengan XP hariannya. */
export function thisWeek(rewards: RewardsSummaryDTO) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: rewards.timezone }).format(new Date());
  const start = Date.parse(today) - ((new Date(today).getUTCDay() + 6) % 7) * DAY_MS;
  return DAYS.map((label, index) => {
    const day = new Date(start + index * DAY_MS).toISOString().slice(0, 10);
    const xp = rewards.recentEntries.filter((entry) => entry.localDay === day).reduce((sum, entry) => sum + entry.amount, 0);
    return { label, xp, isToday: day === today };
  });
}
