// Hari energi mengikuti tengah malam WIB. Murni, supaya gampang diuji.
const DAY_MS = 86_400_000;
const WIB_OFFSET_MS = 7 * 3_600_000;

export function energyDay(now: Date): { start: Date; minutesLeft: number } {
  const start = Math.floor((now.getTime() + WIB_OFFSET_MS) / DAY_MS) * DAY_MS - WIB_OFFSET_MS;
  return { start: new Date(start), minutesLeft: Math.max(1, Math.ceil((start + DAY_MS - now.getTime()) / 60_000)) };
}
