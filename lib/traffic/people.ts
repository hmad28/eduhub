// lib/traffic/people.ts
// Hitungan guru, kelas, murid, dan laporan chat untuk dashboard superadmin.
import { sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { isGuestSql } from "@/lib/guest/data";
import type { AdminChatReportDTO, AdminOverviewDTO, AdminPeopleDTO, ChatReportReason } from "@/types/eduhub";

const LEVEL_ORDER = ["SD", "SMP", "SMA"];

async function query<T>(statement: SQL): Promise<T[]> {
  return (await db.execute(statement)).rows as T[];
}

// Murid = semua akun selain guru dan superadmin. Tamu belum punya akun, jadi tidak dihitung.
const STUDENTS = sql`students AS (
  SELECT u.id FROM users u
  WHERE NOT EXISTS (SELECT 1 FROM user_capabilities c WHERE c.user_id = u.id) AND NOT ${isGuestSql(sql`u.email`)}
)`;

const examDay = sql`((e.created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta')::date`;
const activeSince = (from: string) => sql`active AS (
  SELECT d.user_id, d.local_date AS day FROM learning_days d JOIN students s ON s.id = d.user_id WHERE d.local_date >= ${from}
  UNION
  SELECT e.user_id, ${examDay} FROM exam_results e JOIN students s ON s.id = e.user_id WHERE ${examDay} >= ${from}
)`;

/** Kegiatan belajar pada rentang sekarang dan rentang sebelumnya, plus murid aktif per hari. */
export async function getActivity(previousFrom: string, from: string) {
  const [[totals], days] = await Promise.all([
    query<{ activeStudents: number; previousActive: number; exams: number; previousExams: number; guestsWaiting: number; guestsSaved: number }>(sql`
      WITH ${STUDENTS}, ${activeSince(previousFrom)},
      done AS (SELECT ${examDay} AS day FROM exam_results e JOIN students s ON s.id = e.user_id)
      SELECT
        (SELECT count(DISTINCT user_id)::int FROM active WHERE day >= ${from}) AS "activeStudents",
        (SELECT count(DISTINCT user_id)::int FROM active WHERE day < ${from}) AS "previousActive",
        (SELECT count(*)::int FROM done WHERE day >= ${from}) AS "exams",
        (SELECT count(*)::int FROM done WHERE day >= ${previousFrom} AND day < ${from}) AS "previousExams",
        (SELECT count(*)::int FROM users u WHERE ${isGuestSql(sql`u.email`)} AND ((u.created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta')::date >= ${from}) AS "guestsWaiting",
        (SELECT count(*)::int FROM audit_events a WHERE a.action = 'guest.claimed' AND (a.created_at AT TIME ZONE 'Asia/Jakarta')::date >= ${from}) AS "guestsSaved"
    `),
    query<{ day: string; n: number }>(sql`
      WITH ${STUDENTS}, ${activeSince(from)}
      SELECT day::text AS day, count(DISTINCT user_id)::int AS n FROM active GROUP BY 1
    `),
  ]);
  return { totals, activeOn: new Map(days.map((row) => [row.day, row.n])) };
}

export async function getPeople(today: string, weekStart: string): Promise<Pick<AdminOverviewDTO, "people" | "levels" | "largestClasses" | "chatReports">> {
  const [[people], levels, largestClasses, reports] = await Promise.all([
    query<AdminPeopleDTO>(sql`
      WITH ${STUDENTS},
      open_classes AS (SELECT id FROM classrooms WHERE archived_at IS NULL),
      seats AS (
        SELECT m.user_id, m.classroom_id FROM class_memberships m
        JOIN open_classes o ON o.id = m.classroom_id
        WHERE m.role = 'student' AND m.revoked_at IS NULL
      ),
      active AS (
        SELECT user_id, local_date AS day FROM learning_days WHERE local_date >= ${weekStart}
        UNION
        SELECT user_id, ((created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta')::date FROM exam_results
        WHERE ((created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta')::date >= ${weekStart}
      )
      SELECT
        (SELECT count(*)::int FROM user_capabilities WHERE capability = 'teacher') AS "teachers",
        (SELECT count(*)::int FROM open_classes) AS "classes",
        (SELECT count(*)::int FROM open_classes o WHERE NOT EXISTS (SELECT 1 FROM seats s WHERE s.classroom_id = o.id)) AS "emptyClasses",
        (SELECT count(*)::int FROM students) AS "students",
        (SELECT count(*)::int FROM students s WHERE NOT EXISTS (SELECT 1 FROM seats t WHERE t.user_id = s.id)) AS "studentsWithoutClass",
        (SELECT count(*)::int FROM students s LEFT JOIN learner_profiles p ON p.user_id = s.id WHERE p.grade IS NULL) AS "studentsWithoutGrade",
        (SELECT count(DISTINCT s.id)::int FROM students s JOIN active a ON a.user_id = s.id AND a.day = ${today}) AS "activeToday",
        (SELECT count(DISTINCT s.id)::int FROM students s JOIN active a ON a.user_id = s.id) AS "activeWeek",
        (SELECT count(*)::int FROM exam_results WHERE ((created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Jakarta')::date >= ${weekStart}) AS "examsWeek"
    `),
    query<{ label: string; count: number }>(sql`
      WITH ${STUDENTS}
      SELECT coalesce(p.education_level, 'Belum pilih') AS label, count(*)::int AS count
      FROM students s LEFT JOIN learner_profiles p ON p.user_id = s.id GROUP BY 1
    `),
    query<AdminOverviewDTO["largestClasses"][number]>(sql`
      SELECT c.id, c.name, coalesce(u.name, 'Guru') AS "teacherName", count(m.user_id)::int AS "studentCount"
      FROM classrooms c JOIN users u ON u.id = c.owner_id
      LEFT JOIN class_memberships m ON m.classroom_id = c.id AND m.role = 'student' AND m.revoked_at IS NULL
      WHERE c.archived_at IS NULL GROUP BY c.id, u.name ORDER BY 4 DESC, c.name LIMIT 5
    `),
    query<Omit<AdminChatReportDTO, "reasons" | "reportedAt"> & { reasons: string; reportedAt: string }>(sql`
      SELECT m.id AS "messageId", c.name AS "className", coalesce(u.name, 'Tanpa nama') AS "senderName",
        (m.sender_id = c.owner_id) AS "senderIsTeacher", m.body,
        string_agg(DISTINCT r.reason_code, ',') AS "reasons", min(r.created_at)::text AS "reportedAt"
      FROM class_message_reports r
      JOIN class_messages m ON m.id = r.message_id
      JOIN classrooms c ON c.id = m.classroom_id
      JOIN users u ON u.id = m.sender_id
      WHERE r.resolved_at IS NULL
      GROUP BY m.id, c.name, c.owner_id, u.name ORDER BY min(r.created_at) LIMIT 20
    `),
  ]);
  const position = (label: string) => (LEVEL_ORDER.includes(label) ? LEVEL_ORDER.indexOf(label) : LEVEL_ORDER.length);
  return {
    people,
    levels: levels.sort((a, b) => position(a.label) - position(b.label)),
    largestClasses,
    chatReports: reports.map((row) => ({
      ...row,
      reasons: row.reasons.split(",") as ChatReportReason[],
      reportedAt: new Date(row.reportedAt).toISOString(),
    })),
  };
}
