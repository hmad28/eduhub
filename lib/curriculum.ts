// lib/curriculum.ts
// Daftar mapel dan bab per kelas dari data/kurikulum.json. Dipakai di server saja karena filenya besar.
import kurikulum from "@/data/kurikulum.json";
import type { LearnerProfileDTO } from "@/types/eduhub";
import { SUBJECTS, type SubjectInfo } from "@/lib/subjects";

export type { SubjectInfo };

type SchoolLevel = NonNullable<LearnerProfileDTO["educationLevel"]>;

export interface ChapterInfo {
  title: string;
  subtopics: string[];
}

export interface SubjectWithCount extends SubjectInfo {
  chapterCount: number;
  /** Judul semua bab, untuk menghitung bab yang sudah selesai. */
  chapterTitles: string[];
}

type RawBook = { buku: string; bab: { judul: string; subtopik: string[] }[] };
const DATA = kurikulum as unknown as Record<string, RawBook[] | undefined>;

/** Satu isi per buku. Mapel SMA tertentu punya buku kedua untuk tingkat lanjut. */
export function getBooks(level: SchoolLevel, grade: number, subjectId: string): ChapterInfo[][] {
  return (DATA[`${level}|${grade}|${subjectId}`] ?? []).map((book) =>
    book.bab.map((chapter) => ({ title: chapter.judul, subtopics: chapter.subtopik }))
  );
}

/** Mapel yang ada di kelas ini. Seni Budaya tetap tampil walau daftar babnya belum tersedia. */
export function getSubjects(level: SchoolLevel, grade: number): SubjectWithCount[] {
  return SUBJECTS.map((subject) => {
    const chapterTitles = getBooks(level, grade, subject.id)
      .flat()
      .map((chapter) => chapter.title);
    return { ...subject, chapterTitles, chapterCount: chapterTitles.length };
  }).filter((subject) => subject.chapterCount > 0 || subject.id === "seni-budaya");
}

export function getSubject(subjectId: string): SubjectInfo | null {
  return SUBJECTS.find((subject) => subject.id === subjectId) ?? null;
}
