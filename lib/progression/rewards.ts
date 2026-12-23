import type { RewardEntryDTO, RewardsSummaryDTO } from "@/types/eduhub";

export const DEFAULT_TIMEZONE = "Asia/Jakarta";
export const DAILY_XP_CAP = 300;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIanaTimezone(value: string): boolean {
  if (typeof value !== "string" || value.length === 0 || value.length > 64) return false;
  try {
    Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function localDayForInstant(instant: Date, timezone: string): string {
  const tz = isValidIanaTimezone(timezone) ? timezone : DEFAULT_TIMEZONE;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  const y = get("year");
  const m = get("month");
  const d = get("day");
  const out = `${y}-${m}-${d}`;
  if (!ISO_DATE_RE.test(out)) return new Intl.DateTimeFormat("en-CA", { timeZone: DEFAULT_TIMEZONE }).format(instant);
  return out;
}

export function shiftIsoDay(isoDay: string, deltaDays: number): string {
  const match = ISO_DATE_RE.exec(isoDay);
  if (!match) return isoDay;
  const [y, m, d] = isoDay.split("-").map((n) => Number(n));
  const base = Date.UTC(y, m - 1, d);
  const next = new Date(base + deltaDays * 86_400_000);
  const yy = next.getUTCFullYear();
  const mm = String(next.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(next.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function diffIsoDays(later: string, earlier: string): number {
  if (!ISO_DATE_RE.test(later) || !ISO_DATE_RE.test(earlier)) return Number.NaN;
  const [ly, lm, ld] = later.split("-").map(Number);
  const [ey, em, ed] = earlier.split("-").map(Number);
  const a = Date.UTC(ly, lm - 1, ld);
  const b = Date.UTC(ey, em - 1, ed);
  return Math.round((a - b) / 86_400_000);
}

export function computeStreak(
  dayStringsDesc: string[],
  todayLocalDay: string
): { currentStreakDays: number; longestStreakDays: number; activeToday: boolean } {
  const unique = Array.from(new Set(dayStringsDesc.filter((d) => ISO_DATE_RE.test(d)))).sort((a, b) =>
    b.localeCompare(a)
  );
  const activeToday = unique.includes(todayLocalDay);
  const yesterday = shiftIsoDay(todayLocalDay, -1);

  let currentStreakDays = 0;
  let anchor: string | null = null;
  if (activeToday) anchor = todayLocalDay;
  else if (unique.includes(yesterday)) anchor = yesterday;

  if (anchor) {
    let cursor = anchor;
    for (const day of unique) {
      if (day > cursor) continue;
      if (day === cursor) {
        currentStreakDays += 1;
        cursor = shiftIsoDay(cursor, -1);
      } else {
        break;
      }
    }
  }

  let longestStreakDays = 0;
  let run = 0;
  let prev: string | null = null;
  const asc = [...unique].sort((a, b) => a.localeCompare(b));
  for (const day of asc) {
    if (prev && diffIsoDays(day, prev) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreakDays) longestStreakDays = run;
    prev = day;
  }

  return { currentStreakDays, longestStreakDays, activeToday };
}

export interface XpLedgerRow {
  id: string;
  eventKey: string;
  amount: number;
  localDay: string | Date;
  createdAt: Date;
}

export function toRewardEntry(row: XpLedgerRow): RewardEntryDTO {
  const localDay =
    typeof row.localDay === "string"
      ? row.localDay.slice(0, 10)
      : row.localDay.toISOString().slice(0, 10);
  return {
    id: row.id,
    eventKey: row.eventKey,
    amount: row.amount,
    localDay,
    createdAt: row.createdAt.toISOString(),
  };
}

export function buildRewardsSummary(input: {
  totalXp: number;
  learningDayStringsDesc: string[];
  recentEntries: XpLedgerRow[];
  timezone: string;
  now?: Date;
}): RewardsSummaryDTO {
  const tz = isValidIanaTimezone(input.timezone) ? input.timezone : DEFAULT_TIMEZONE;
  const today = localDayForInstant(input.now ?? new Date(), tz);
  const streak = computeStreak(input.learningDayStringsDesc, today);
  return {
    totalXp: Math.max(0, Math.trunc(input.totalXp)),
    currentStreakDays: streak.currentStreakDays,
    longestStreakDays: streak.longestStreakDays,
    activeToday: streak.activeToday,
    timezone: tz,
    recentEntries: input.recentEntries.map(toRewardEntry),
  };
}

export function normalizeTimezone(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_TIMEZONE;
  const trimmed = value.trim();
  return isValidIanaTimezone(trimmed) ? trimmed : DEFAULT_TIMEZONE;
}

export function buildXpEventKey(parts: {
  userId: string;
  contextId: string;
  nodeId?: string | null;
  recommendationCycleId?: string | null;
  rewardType: string;
}): string {
  const scope = parts.nodeId ?? parts.recommendationCycleId ?? "global";
  return `user:${parts.userId}:context:${parts.contextId}:scope:${scope}:reward:${parts.rewardType}`;
}

export function xpAwardForEvent(input: {
  eventKey: string;
  amount: number;
  existingEventKeys: ReadonlySet<string> | readonly string[];
  awardedToday: number;
  cap?: number;
}): { awarded: number; deduped: boolean; capped: boolean; nextAwardedToday: number } {
  const cap = input.cap ?? DAILY_XP_CAP;
  const existing = input.existingEventKeys instanceof Set ? input.existingEventKeys : new Set(input.existingEventKeys);
  if (existing.has(input.eventKey)) {
    return { awarded: 0, deduped: true, capped: false, nextAwardedToday: Math.max(0, Math.trunc(input.awardedToday)) };
  }
  const remaining = Math.max(0, cap - Math.max(0, Math.trunc(input.awardedToday)));
  const requested = Math.max(0, Math.trunc(input.amount));
  const awarded = Math.min(requested, remaining);
  return {
    awarded,
    deduped: false,
    capped: requested > remaining,
    nextAwardedToday: Math.max(0, Math.trunc(input.awardedToday)) + awarded,
  };
}
