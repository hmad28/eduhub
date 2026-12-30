// lib/landing-subjects.ts
// Ringkasan kurikulum untuk halaman depan. Dihitung di server, yang dikirim ke browser cuma secukupnya.
import { getSubjects } from "@/lib/curriculum";
import { SUBJECTS } from "@/lib/subjects";

export interface LandingSubject {
  id: string;
  name: string;
  chapterCount: number;
  /** Contoh isi satu kelas. Kosong kalau daftar babnya belum ada. */
  sample: { grade: number; titles: string[] } | null;
}

const LEVELS = [
  ["SD", [1, 2, 3, 4, 5, 6]],
  ["SMP", [7, 8, 9]],
  ["SMA", [10, 11, 12]],
] as const;

// Judul yang pendek lebih enak dibaca di papan, dan contohnya sebaiknya empat bab.
const awkwardness = (titles: string[]) => Math.max(...titles.slice(0, 4).map((title) => title.length)) + (titles.length < 4 ? 40 : 0);

export const landingSubjects: LandingSubject[][] = LEVELS.map(([level, grades]) =>
  SUBJECTS.flatMap(({ id, name }) => {
    const byGrade = grades.flatMap((grade) => {
      const titles = getSubjects(level, grade).find((subject) => subject.id === id)?.chapterTitles;
      return titles ? [{ grade, titles }] : [];
    });
    if (!byGrade.length) return [];
    const filled = byGrade.filter((item) => item.titles.length);
    const best = filled.length ? filled.reduce((a, b) => (awkwardness(b.titles) < awkwardness(a.titles) ? b : a)) : null;
    return [{ id, name, chapterCount: filled.reduce((sum, item) => sum + item.titles.length, 0), sample: best && { grade: best.grade, titles: best.titles.slice(0, 4) } }];
  })
);

export const landingChapterCount = landingSubjects.flat().reduce((sum, subject) => sum + subject.chapterCount, 0);
