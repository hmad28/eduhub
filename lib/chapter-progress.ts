// lib/chapter-progress.ts
// Mencocokkan petualangan murid dengan bab di daftar mapel. Tanpa I/O.
import type { LearningContextSummaryDTO } from "@/types/eduhub";

/**
 * Petualangan yang dimulai dari sebuah bab menyimpan topik "<mapel> kelas 5: <bab>" (atau "grade 5" dalam bahasa Inggris).
 * Kalau murid mengubah topiknya sebelum dibuat, petualangannya tidak lagi dihitung sebagai bab itu.
 */
export function findChapterContext<T extends Pick<LearningContextSummaryDTO, "sourceTitle">>(contexts: readonly T[], grade: number, chapterTitle: string): T | undefined {
  const ending = ` ${grade}: ${chapterTitle}`.toLowerCase();
  return contexts.find((context) => context.sourceTitle?.trim().toLowerCase().endsWith(ending));
}
