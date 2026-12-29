// lib/guest/session.ts
// Siapa yang sedang belajar: akun yang masuk, atau tamu dengan sesi sementara.
import { randomUUID } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { after, type NextRequest } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { AuthzError, isValidUuid } from "@/lib/authz";
import { db, users } from "@/lib/db";
import { limitCaller } from "@/lib/rate-limit";
import { deleteExpiredGuests } from "./data";
import { GUEST_COOKIE, GUEST_DAYS, GUEST_MAX_AGE_SEC, guestEmail, openGuest, sealGuest } from "./rules";

export interface Learner {
  userId: string;
  isGuest: boolean;
}

const secret = () => process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "";
const nowSec = () => Math.floor(Date.now() / 1000);

/** Cookie yang sah saja tidak cukup: datanya bisa sudah dipindah ke akun atau dibersihkan. */
export const readGuestId = cache(async (): Promise<string | null> => {
  const id = openGuest((await cookies()).get(GUEST_COOKIE)?.value, nowSec(), secret());
  if (!id) return null;
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.id, id), eq(users.email, guestEmail(id)), gt(users.createdAt, sql`now() at time zone 'utc' - make_interval(days => ${GUEST_DAYS})`)));
  return row?.id ?? null;
});

export const readLearner = cache(async (): Promise<Learner | null> => {
  const userId = (await auth())?.user?.id;
  if (userId && isValidUuid(userId)) return { userId, isGuest: false };
  const guestId = await readGuestId();
  return guestId ? { userId: guestId, isGuest: true } : null;
});

export async function requireLearner(): Promise<Learner> {
  const learner = await readLearner();
  if (!learner) throw new AuthzError(401, "UNAUTHORIZED", "Sesi cobamu sudah habis. Masuk dulu, atau mulai lagi dari pilih kelas.");
  return learner;
}

/** Hanya dipanggil dari rute POST/PATCH, jadi bot yang cuma membuka halaman tidak membuat baris apa pun. */
export async function readOrStartLearner(request: NextRequest): Promise<Learner | null> {
  const learner = await readLearner();
  if (learner) return learner;
  if (!secret() || (await limitCaller(request, "guestStart", null))) return null;
  const id = randomUUID();
  await db.insert(users).values({ id, email: guestEmail(id) });
  (await cookies()).set(GUEST_COOKIE, sealGuest(id, nowSec(), secret()), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: GUEST_MAX_AGE_SEC,
  });
  // Pembersihan sesekali, cukup tanpa cron.
  if (Math.random() < 0.1) after(() => deleteExpiredGuests().catch(() => {}));
  return { userId: id, isGuest: true };
}

export async function clearGuestCookie(): Promise<void> {
  (await cookies()).delete(GUEST_COOKIE);
}
