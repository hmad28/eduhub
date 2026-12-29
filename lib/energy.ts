// lib/energy.ts
// Energi harian untuk fitur yang memanggil AI. Belajar, latihan, dan mengulang tidak memakainya.
import { and, eq, sql } from "drizzle-orm";
import { db, rateLimits } from "@/lib/db";
import { getGenerationQuotas } from "@/lib/feature-flags";
import { energyDay } from "@/lib/energy-day";
import { ServiceError } from "@/lib/service-error";
import type { EnergyDTO } from "@/types/eduhub";

interface Owner {
  userId: string;
  isGuest: boolean;
}

const keyOf = (userId: string) => `energi:${userId}`;

/** Satu-satunya tempat yang menentukan jatah harian. Paket berbayar, kalau nanti ada, cukup diperiksa di sini. */
function maxEnergy({ isGuest }: Owner): number {
  const quotas = getGenerationQuotas();
  return isGuest ? quotas.maxPerGuestDay : quotas.maxPerUserDay;
}

export async function getEnergy(owner: Owner, now = new Date()): Promise<EnergyDTO> {
  const day = energyDay(now);
  const max = maxEnergy(owner);
  const [row] = await db
    .select({ used: rateLimits.count })
    .from(rateLimits)
    .where(and(eq(rateLimits.key, keyOf(owner.userId)), eq(rateLimits.windowStart, day.start)));
  return { left: Math.max(0, max - (row?.used ?? 0)), max, minutesToFull: day.minutesLeft };
}

/** Ditolak bila habis. Satu pernyataan SQL, jadi dua permintaan bersamaan tidak bisa memakai energi terakhir dua kali. */
export async function spendEnergy(owner: Owner, now = new Date()): Promise<void> {
  const max = maxEnergy(owner);
  const spent = await db
    .insert(rateLimits)
    .values({ key: keyOf(owner.userId), windowStart: energyDay(now).start, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
      setWhere: sql`${rateLimits.count} < ${max}`,
    })
    .returning({ count: rateLimits.count });
  if (!spent.length) {
    throw owner.isGuest
      ? new ServiceError(429, "RATE_LIMITED", "Energi cobamu sudah habis. Masuk biar dapat lebih banyak tiap hari.")
      : new ServiceError(429, "RATE_LIMITED", "Energimu habis. Besok penuh lagi.");
  }
}

/** Kembalikan energi kalau AI-nya gagal, supaya murid tidak membayar untuk hasil yang tidak jadi. */
export async function refundEnergy(userId: string, now = new Date()): Promise<void> {
  await db
    .update(rateLimits)
    .set({ count: sql`greatest(${rateLimits.count} - 1, 0)` })
    .where(and(eq(rateLimits.key, keyOf(userId)), eq(rateLimits.windowStart, energyDay(now).start)));
}
