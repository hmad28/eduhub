// lib/progression/award.ts
// Satu-satunya jalur pemberian XP. Selalu dipanggil di dalam transaksi submit.
import { and, eq, sql } from "drizzle-orm";
import { learningDays, userPreferences, xpLedger, type DbTx } from "@/lib/db";
import { DAILY_XP_CAP, localDayForInstant, normalizeTimezone } from "./rewards";

export const XP_AMOUNTS = {
  LESSON: 5,
  PRACTICE: 10,
  RECOVERY: 10,
  CHALLENGE: 25,
  WORLD: 20,
} as const;

export async function localDayOf(tx: DbTx, userId: string, now: Date): Promise<string> {
  const [pref] = await tx
    .select({ timezone: userPreferences.timezone })
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);
  return localDayForInstant(now, normalizeTimezone(pref?.timezone));
}

export async function recordLearningDay(tx: DbTx, userId: string, localDate: string, now: Date) {
  await tx
    .insert(learningDays)
    .values({ userId, localDate, firstEventAt: now })
    .onConflictDoNothing();
}

/** Mengembalikan XP yang benar-benar masuk: 0 bila sudah pernah diberikan atau batas harian penuh. */
export async function awardXp(
  tx: DbTx,
  input: { userId: string; contextId: string; eventKey: string; amount: number; localDay: string }
): Promise<number> {
  // Kunci per akun supaya dua submit bersamaan tidak sama-sama lolos batas harian.
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`xp:${input.userId}`}))`);
  const [today] = await tx
    .select({ total: sql<number>`coalesce(sum(${xpLedger.amount}), 0)::int` })
    .from(xpLedger)
    .where(and(eq(xpLedger.userId, input.userId), eq(xpLedger.localDay, input.localDay)));
  const amount = Math.min(input.amount, Math.max(0, DAILY_XP_CAP - Number(today?.total ?? 0)));
  if (amount === 0) return 0;
  const inserted = await tx
    .insert(xpLedger)
    .values({
      userId: input.userId,
      contextId: input.contextId,
      eventKey: input.eventKey,
      amount,
      localDay: input.localDay,
    })
    .onConflictDoNothing({ target: [xpLedger.userId, xpLedger.eventKey] })
    .returning({ amount: xpLedger.amount });
  return inserted[0]?.amount ?? 0;
}
