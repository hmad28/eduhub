// lib/traffic/overview.ts
// Ringkasan untuk dashboard superadmin. Pemanggil wajib sudah lolos requireSuperadmin().
import { and, count, desc, eq, gte, ne, sql, sum } from "drizzle-orm";
import { accounts, db, learnerProfiles, trafficDaily, trafficVisitors, users } from "@/lib/db";
import { localDayForInstant, shiftIsoDay } from "@/lib/progression/rewards";
import type { AdminOverviewDTO, AdminRangeDays } from "@/types/eduhub";
import { getPeople } from "./people";
import { INTERNAL_SOURCE, maskEmail, TRAFFIC_TIMEZONE } from "./rules";

const NEWEST = 10;
const TOP_PAGES = 8;

// `users.created_at` disimpan tanpa zona dalam UTC.
const signupDay = sql<string>`((${users.createdAt} AT TIME ZONE 'UTC') AT TIME ZONE ${sql.raw(`'${TRAFFIC_TIMEZONE}'`)})::date::text`;
const isGoogle = sql<boolean>`EXISTS (SELECT 1 FROM ${accounts} WHERE ${accounts.userId} = ${users.id} AND ${accounts.provider} = 'google')`;

export async function getAdminOverview(rangeDays: AdminRangeDays): Promise<AdminOverviewDTO> {
  const today = localDayForInstant(new Date(), TRAFFIC_TIMEZONE);
  const from = shiftIsoDay(today, 1 - rangeDays);
  const inRange = gte(trafficDaily.localDay, from);
  const arrivals = and(inRange, ne(trafficDaily.source, INTERNAL_SOURCE));
  const total = sum(trafficDaily.views).mapWith(Number);

  const [online, allUsers, visitors, views, signups, pages, sources, devices, newest, people] = await Promise.all([
    db.select({ n: count() }).from(trafficVisitors).where(gte(trafficVisitors.lastSeenAt, sql`now() - interval '5 minutes'`)),
    db.select({ n: count() }).from(users),
    db.select({ day: trafficVisitors.localDay, n: count() }).from(trafficVisitors).where(gte(trafficVisitors.localDay, from)).groupBy(trafficVisitors.localDay),
    db.select({ day: trafficDaily.localDay, n: total }).from(trafficDaily).where(inRange).groupBy(trafficDaily.localDay),
    db
      .select({ day: signupDay, google: isGoogle, n: count() })
      .from(users)
      .where(sql`${signupDay} >= ${from}`)
      .groupBy(sql`1`, sql`2`),
    db.select({ label: trafficDaily.page, count: total }).from(trafficDaily).where(inRange).groupBy(trafficDaily.page).orderBy(desc(total)).limit(TOP_PAGES),
    db.select({ label: trafficDaily.source, count: total }).from(trafficDaily).where(arrivals).groupBy(trafficDaily.source).orderBy(desc(total)),
    db.select({ label: trafficDaily.device, count: total }).from(trafficDaily).where(arrivals).groupBy(trafficDaily.device).orderBy(desc(total)),
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        google: isGoogle,
        educationLevel: learnerProfiles.educationLevel,
        grade: learnerProfiles.grade,
        createdAt: sql<string>`(${users.createdAt} AT TIME ZONE 'UTC')::text`,
      })
      .from(users)
      .leftJoin(learnerProfiles, eq(learnerProfiles.userId, users.id))
      .orderBy(desc(users.createdAt))
      .limit(NEWEST),
    getPeople(today, shiftIsoDay(today, -6)),
  ]);

  const visitorsOn = new Map(visitors.map((row) => [row.day, row.n]));
  const viewsOn = new Map(views.map((row) => [row.day, row.n]));
  const signupsOn = (day: string, google: boolean) => signups.find((row) => row.day === day && row.google === google)?.n ?? 0;

  return {
    onlineNow: online[0]?.n ?? 0,
    totalUsers: allUsers[0]?.n ?? 0,
    ...people,
    days: Array.from({ length: rangeDays }, (_, index) => {
      const day = shiftIsoDay(from, index);
      return {
        day,
        visitors: visitorsOn.get(day) ?? 0,
        views: viewsOn.get(day) ?? 0,
        signupsGoogle: signupsOn(day, true),
        signupsEmail: signupsOn(day, false),
      };
    }),
    pages,
    sources,
    devices,
    newestUsers: newest.map(({ email, google, name, createdAt, ...user }) => ({
      ...user,
      name: name?.trim() || "Tanpa nama",
      maskedEmail: maskEmail(email),
      method: google ? "google" : "email",
      createdAt: new Date(createdAt).toISOString(),
    })),
  };
}
