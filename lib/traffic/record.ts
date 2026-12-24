// lib/traffic/record.ts
import { lt, sql } from "drizzle-orm";
import { db, trafficDaily, trafficVisitors } from "@/lib/db";
import { localDayForInstant, shiftIsoDay } from "@/lib/progression/rewards";
import { rateLimit } from "@/lib/rate-limit";
import { deviceLabel, INTERNAL_SOURCE, pageLabel, sourceLabel, TRAFFIC_TIMEZONE, visitorHash } from "./rules";

const LIMIT = { max: 60, windowSec: 60 };
const KEEP_VISITOR_DAYS = 120;

export async function recordVisit(input: {
  path: string;
  /** null bila ini perpindahan halaman di dalam EduHub. */
  referrer: string | null;
  ip: string;
  userAgent: string;
  host: string;
  secret: string;
}): Promise<void> {
  const localDay = localDayForInstant(new Date(), TRAFFIC_TIMEZONE);
  const hash = visitorHash(localDay, input.ip, input.userAgent, input.secret);
  if (await rateLimit(`traffic:${hash}`, LIMIT)) return;

  await Promise.all([
    db
      .insert(trafficVisitors)
      .values({ localDay, visitorHash: hash })
      .onConflictDoUpdate({
        target: [trafficVisitors.localDay, trafficVisitors.visitorHash],
        set: { lastSeenAt: sql`now()` },
      }),
    db
      .insert(trafficDaily)
      .values({
        localDay,
        page: pageLabel(input.path),
        source: input.referrer === null ? INTERNAL_SOURCE : sourceLabel(input.referrer, input.host, input.userAgent),
        device: deviceLabel(input.userAgent),
        views: 1,
      })
      .onConflictDoUpdate({
        target: [trafficDaily.localDay, trafficDaily.page, trafficDaily.source, trafficDaily.device],
        set: { views: sql`${trafficDaily.views} + 1` },
      }),
  ]);

  // Pembersihan sesekali, cukup tanpa cron.
  if (Math.random() < 0.005) {
    await db.delete(trafficVisitors).where(lt(trafficVisitors.localDay, shiftIsoDay(localDay, -KEEP_VISITOR_DAYS)));
  }
}
