// lib/progression/leaderboard.ts
import { sql } from "drizzle-orm";
import { requireClassroomMember } from "@/lib/authz";
import { db } from "@/lib/db";
import { isGuestSql } from "@/lib/guest/data";
import { ServiceError } from "@/lib/service-error";
import type { LeaderboardDTO, LeaderboardRowDTO, LeaderboardScope } from "@/types/eduhub";
import { getLearnerProfile } from "./profile";
import { avatarOf, nicknameOf, sliceBoard, TOP_SIZE, weekStartOf } from "./leaderboard-rules";
import { DEFAULT_TIMEZONE, localDayForInstant } from "./rewards";

interface BoardRow extends Record<string, unknown> {
  user_id: string;
  name: string | null;
  grade: number | null;
  xp: number;
  rank: number;
}

/**
 * XP minggu berjalan. Murid yang mematikan peringkat dan akun guru tidak pernah ikut dihitung,
 * kecuali baris milik peminta sendiri yang hanya ia lihat bila ia memang ikut.
 */
export async function getLeaderboard(
  userId: string,
  scope: LeaderboardScope,
  classroomId?: string
): Promise<LeaderboardDTO> {
  const profile = await getLearnerProfile(userId);
  const weekStart = weekStartOf(localDayForInstant(new Date(), DEFAULT_TIMEZONE));

  let label = "Semua EduHub";
  let filter = sql`true`;
  if (scope === "class") {
    if (!classroomId) throw new ServiceError(400, "INVALID_INPUT", "Pilih kelasnya dulu.");
    await requireClassroomMember(classroomId, userId);
    const found = await db.execute<{ name: string }>(
      sql`select name from classrooms where id = ${classroomId}::uuid`
    );
    label = found.rows[0]?.name ?? "Kelas";
    filter = sql`exists (select 1 from class_memberships m where m.classroom_id = ${classroomId}::uuid
      and m.user_id = u.id and m.role = 'student' and m.revoked_at is null)`;
  } else if (scope === "grade") {
    if (profile.grade === null) {
      throw new ServiceError(422, "UNPROCESSABLE_CONTENT", "Pilih kelasmu dulu, ya.");
    }
    label = `Kelas ${profile.grade}`;
    filter = sql`p.grade = ${profile.grade}`;
  }

  const result = await db.execute<BoardRow>(sql`
    with board as (
      select u.id as user_id, u.name, p.grade, sum(x.amount)::int as xp,
        rank() over (order by sum(x.amount) desc)::int as rank,
        row_number() over (order by sum(x.amount) desc, min(x.created_at), u.id)::int as pos
      from xp_ledger x
      join users u on u.id = x.user_id
      left join learner_profiles p on p.user_id = u.id
      where x.local_day >= ${weekStart}::date
        and coalesce(p.leaderboard_visible, true)
        and not exists (select 1 from user_capabilities c where c.user_id = u.id)
        and not ${isGuestSql(sql`u.email`)}
        and ${filter}
      group by u.id, u.name, p.grade
      having sum(x.amount) > 0
    ), mine as (select pos from board where user_id = ${userId}::uuid)
    select user_id, name, grade, xp, rank from board
    where pos <= ${TOP_SIZE} or pos between (select pos from mine) - 1 and (select pos from mine) + 1
    order by pos`);

  const rows: LeaderboardRowDTO[] = result.rows.map((r) => ({
    rank: Number(r.rank),
    nickname: nicknameOf(r.name),
    avatar: avatarOf(r.user_id),
    grade: r.grade === null ? null : Number(r.grade),
    xp: Number(r.xp),
    isMe: r.user_id === userId,
  }));

  return { scope, label, weekStart, visible: profile.leaderboardVisible, ...sliceBoard(rows) };
}
