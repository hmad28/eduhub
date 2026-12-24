// lib/exam/history.ts
import { desc, eq, sql } from "drizzle-orm";
import { db, examResults, exams } from "@/lib/db";
import { EXAM_CONFIG } from "@/lib/constants";
import type { ExamHistoryDTO } from "@/types/eduhub";
import { getUserStats } from "./stats";
import { findWeakConcepts } from "./weak-concepts";

const LIST_LIMIT = 100;
const REVIEWED_EXAMS = 10;

/** Riwayat UjianKu milik satu pengguna. */
export async function getExamHistory(userId: string): Promise<ExamHistoryDTO> {
  const [stats, rows, reviewed] = await Promise.all([
    getUserStats(userId, 1),
    db
      .select({
        resultId: examResults.id,
        subject: exams.mataPelajaran,
        educationLevel: exams.jenjang,
        grade: exams.kelas,
        score: examResults.nilaiTotal,
        status: examResults.status,
        correct: examResults.benarPG,
        wrong: examResults.salahPG,
        createdAt: sql<string>`(${examResults.createdAt} AT TIME ZONE 'UTC')::text`,
      })
      .from(examResults)
      .innerJoin(exams, eq(exams.id, examResults.examId))
      .where(eq(examResults.userId, userId))
      .orderBy(desc(examResults.createdAt))
      .limit(LIST_LIMIT),
    db
      .select({ subject: exams.mataPelajaran, grading: examResults.penilaianDetail, review: examResults.pembahasan })
      .from(examResults)
      .innerJoin(exams, eq(exams.id, examResults.examId))
      .where(eq(examResults.userId, userId))
      .orderBy(desc(examResults.createdAt))
      .limit(REVIEWED_EXAMS),
  ]);
  return {
    total: stats.totalExams,
    average: stats.averageScore,
    passed: stats.passCount,
    passingScore: EXAM_CONFIG.PASSING_GRADE,
    subjects: stats.subjectStats.map((item) => ({ subject: item.mataPelajaran, count: item.count, average: item.avgScore })),
    weakConcepts: findWeakConcepts(reviewed),
    exams: rows.map(({ status, wrong, createdAt, score, ...row }) => ({
      ...row,
      score: Math.round(score),
      passed: status === "LULUS",
      questionCount: row.correct + wrong,
      createdAt: new Date(createdAt).toISOString(),
    })),
  };
}
