// lib/guest/data.ts
// Memindahkan atau menghapus data tamu. Pemanggil wajib sudah membuktikan kepemilikannya lewat cookie.
import { sql, type SQL } from "drizzle-orm";
import { db, withTransaction, type DbTx } from "@/lib/db";
import { DAILY_XP_CAP } from "@/lib/progression/rewards";
import type { GuestSummaryDTO } from "@/types/eduhub";
import { GUEST_DAYS, GUEST_EMAIL_DOMAIN } from "./rules";

const PATTERN = `%@${GUEST_EMAIL_DOMAIN}`;
/** Penyaring tamu untuk hitungan dan daftar pengguna. `email` adalah kolomnya, misalnya sql`u.email`. */
export const isGuestSql = (email: SQL) => sql`${email} LIKE ${PATTERN}`;

export async function getGuestSummary(guestId: string): Promise<GuestSummaryDTO> {
  const { rows } = await db.execute(sql`
    SELECT
      (SELECT count(*)::int FROM adventures WHERE owner_id = ${guestId} AND archived_at IS NULL) AS "adventures",
      (SELECT count(*)::int FROM exam_results WHERE user_id = ${guestId}) AS "exams",
      (SELECT coalesce(sum(amount), 0)::int FROM xp_ledger WHERE user_id = ${guestId}) AS "xp"
  `);
  return rows[0] as unknown as GuestSummaryDTO;
}

/**
 * Pindahkan semua hasil belajar tamu ke akun, lalu hapus tamunya. Mengembalikan false bila sudah pernah dipindah.
 * XP tetap tunduk pada batas harian akun, supaya sesi tamu tidak bisa dipakai menumpuk peringkat.
 */
export async function claimGuest(guestId: string, userId: string, requestId: string): Promise<boolean> {
  return withTransaction(async (tx) => {
    const locked = await tx.execute(sql`SELECT id FROM users WHERE id = ${guestId} AND email LIKE ${PATTERN} FOR UPDATE`);
    if (!locked.rows.length || guestId === userId) return false;
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`xp:${userId}`}))`);

    await tx.execute(sql`UPDATE source_snapshots SET owner_id = ${userId} WHERE owner_id = ${guestId}`);
    await tx.execute(sql`UPDATE generation_jobs SET actor_id = ${userId} WHERE actor_id = ${guestId}`);
    await tx.execute(sql`UPDATE adventures SET owner_id = ${userId} WHERE owner_id = ${guestId}`);
    await tx.execute(sql`UPDATE learning_contexts SET learner_id = ${userId} WHERE learner_id = ${guestId}`);
    await tx.execute(sql`UPDATE exams SET user_id = ${userId} WHERE user_id = ${guestId}`);
    await tx.execute(sql`UPDATE exam_results SET user_id = ${userId} WHERE user_id = ${guestId}`);
    await tx.execute(sql`UPDATE issue_reports SET reporter_id = ${userId} WHERE reporter_id = ${guestId}`);
    await tx.execute(sql`UPDATE audit_events SET actor_id = ${userId} WHERE actor_id = ${guestId}`);
    await tx.execute(sql`
      INSERT INTO learning_days (user_id, local_date, first_event_at)
      SELECT ${userId}::uuid, local_date, first_event_at FROM learning_days WHERE user_id = ${guestId}
      ON CONFLICT DO NOTHING
    `);
    await tx.execute(sql`
      UPDATE xp_ledger x SET user_id = ${userId}, event_key = replace(x.event_key, ${guestId}, ${userId})
      FROM (
        SELECT g.id, sum(g.amount) OVER (PARTITION BY g.local_day ORDER BY g.created_at, g.id)
          + coalesce((SELECT sum(o.amount) FROM xp_ledger o WHERE o.user_id = ${userId} AND o.local_day = g.local_day), 0) AS total
        FROM xp_ledger g WHERE g.user_id = ${guestId}
      ) ranked
      WHERE ranked.id = x.id AND ranked.total <= ${DAILY_XP_CAP}
    `);
    // Kelas yang sudah dipilih di akun menang; pilihan tamu cuma mengisi yang kosong.
    await tx.execute(sql`
      INSERT INTO learner_profiles (user_id, education_level, grade)
      SELECT ${userId}::uuid, education_level, grade FROM learner_profiles WHERE user_id = ${guestId} AND grade IS NOT NULL
      ON CONFLICT (user_id) DO UPDATE SET education_level = excluded.education_level, grade = excluded.grade, updated_at = now()
      WHERE learner_profiles.grade IS NULL
    `);
    await tx.execute(sql`
      INSERT INTO audit_events (actor_id, action, target_type, target_id, request_id)
      VALUES (${userId}, 'guest.claimed', 'user', ${userId}, ${requestId})
    `);
    await tx.execute(sql`DELETE FROM users WHERE id = ${guestId}`);
    return true;
  });
}

// Urutannya mengikuti kunci asing RESTRICT di isi petualangan.
async function removeGuest(tx: DbTx, guestId: string): Promise<void> {
  const versions = sql`(SELECT v.id FROM adventure_versions v JOIN adventures a ON a.id = v.adventure_id WHERE a.owner_id = ${guestId})`;
  await tx.execute(sql`DELETE FROM learning_contexts WHERE learner_id = ${guestId}`);
  await tx.execute(sql`DELETE FROM node_items WHERE version_id IN ${versions}`);
  await tx.execute(sql`DELETE FROM items WHERE version_id IN ${versions}`);
  await tx.execute(sql`DELETE FROM nodes WHERE version_id IN ${versions}`);
  await tx.execute(sql`DELETE FROM topics WHERE version_id IN ${versions}`);
  await tx.execute(sql`DELETE FROM adventures WHERE owner_id = ${guestId}`);
  await tx.execute(sql`DELETE FROM source_snapshots WHERE owner_id = ${guestId}`);
  await tx.execute(sql`DELETE FROM exams WHERE user_id = ${guestId}`);
  await tx.execute(sql`DELETE FROM users WHERE id = ${guestId}`);
}

export async function deleteGuest(guestId: string): Promise<void> {
  await withTransaction(async (tx) => {
    const locked = await tx.execute(sql`SELECT id FROM users WHERE id = ${guestId} AND email LIKE ${PATTERN} FOR UPDATE`);
    if (locked.rows.length) await removeGuest(tx, guestId);
  });
}

/** Tamu yang tidak pernah masuk dihapus beserta semua datanya. */
export async function deleteExpiredGuests(limit = 20): Promise<number> {
  const { rows } = await db.execute(sql`
    SELECT id FROM users
    WHERE email LIKE ${PATTERN} AND created_at < now() at time zone 'utc' - make_interval(days => ${GUEST_DAYS + 1})
    ORDER BY created_at LIMIT ${limit}
  `);
  for (const row of rows) await deleteGuest(String(row.id));
  return rows.length;
}
