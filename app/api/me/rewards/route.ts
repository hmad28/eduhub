import { desc, eq, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db, learningDays, userPreferences, xpLedger } from "@/lib/db";
import { apiError, apiOk } from "@/lib/api-response";
import { buildRewardsSummary, DEFAULT_TIMEZONE, normalizeTimezone } from "@/lib/progression/rewards";

export const dynamic = "force-dynamic";

function toIsoDay(value: unknown): string {
  if (typeof value === "string") return value.slice(0, 10);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return apiError(401, "UNAUTHORIZED", "Silakan login untuk melihat progres XP.");

  try {
    const [prefRow] = await db
      .select({ timezone: userPreferences.timezone })
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1);

    const timezone = normalizeTimezone(prefRow?.timezone ?? DEFAULT_TIMEZONE);

    const [totalRow] = await db
      .select({ total: sql<number>`coalesce(sum(${xpLedger.amount}), 0)::int` })
      .from(xpLedger)
      .where(eq(xpLedger.userId, userId));

    const dayRows = await db
      .select({ localDate: learningDays.localDate })
      .from(learningDays)
      .where(eq(learningDays.userId, userId))
      .orderBy(desc(learningDays.localDate))
      .limit(400);

    const recentRows = await db
      .select({
        id: xpLedger.id,
        eventKey: xpLedger.eventKey,
        amount: xpLedger.amount,
        localDay: xpLedger.localDay,
        createdAt: xpLedger.createdAt,
      })
      .from(xpLedger)
      .where(eq(xpLedger.userId, userId))
      .orderBy(desc(xpLedger.createdAt))
      .limit(100);

    const dayStrings = dayRows.map((r) => toIsoDay(r.localDate));

    const summary = buildRewardsSummary({
      totalXp: Number(totalRow?.total ?? 0),
      learningDayStringsDesc: dayStrings,
      recentEntries: recentRows,
      timezone,
    });

    return apiOk(summary);
  } catch (error) {
    console.error("Get rewards failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Gagal mengambil progres XP.");
  }
}
