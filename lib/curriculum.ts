// lib/curriculum.ts
// Daftar mapel dan bab per kelas dari data/kurikulum.json. Dipakai di server saja karena filenya besar.
import kurikulum from "@/data/kurikulum.json";
import type { AdventureThemeId, LearnerProfileDTO } from "@/types/eduhub";

type SchoolLevel = NonNullable<LearnerProfileDTO["educationLevel"]>;

export interface SubjectInfo {
  id: string;
  name: string;
  /** Warna latar muda untuk judul mapel. */
  tint: string;
  theme: AdventureThemeId;
}

export interface ChapterInfo {
  title: string;
  subtopics: string[];
}

export interface SubjectWithCount extends SubjectInfo {
  chapterCount: number;
}

const TINT = {
  purple: "#C9BEFF",
  green: "#A0EBC0",
  yellow: "#FFEAB8",
  teal: "#B5F0E8",
  red: "#FFD0D8",
  blue: "#BFE6FF",
  orange: "#FFD6C7",
  pink: "#FBD0F2",
  lime: "#DDF3A8",
} as const;

const SUBJECTS: SubjectInfo[] = [
  { id: "matematika", name: "Matematika", tint: TINT.purple, theme: "indigo" },
  { id: "ipa", name: "IPA", tint: TINT.green, theme: "emerald" },
  { id: "ips", name: "IPS", tint: TINT.yellow, theme: "amber" },
  { id: "fisika", name: "Fisika", tint: TINT.teal, theme: "emerald" },
  { id: "kimia", name: "Kimia", tint: TINT.red, theme: "rose" },
  { id: "biologi", name: "Biologi", tint: TINT.green, theme: "emerald" },
  { id: "bahasa-indonesia", name: "Bahasa Indonesia", tint: TINT.red, theme: "rose" },
  { id: "bahasa-inggris", name: "Bahasa Inggris", tint: TINT.blue, theme: "sky" },
  { id: "pkn", name: "PKN", tint: TINT.orange, theme: "rose" },
  { id: "sejarah", name: "Sejarah", tint: TINT.yellow, theme: "amber" },
  { id: "geografi", name: "Geografi", tint: TINT.blue, theme: "sky" },
  { id: "ekonomi", name: "Ekonomi", tint: TINT.teal, theme: "emerald" },
  { id: "sosiologi", name: "Sosiologi", tint: TINT.orange, theme: "amber" },
  { id: "seni-budaya", name: "Seni Budaya", tint: TINT.pink, theme: "indigo" },
  { id: "pjok", name: "PJOK", tint: TINT.lime, theme: "emerald" },
];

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
  return SUBJECTS.map((subject) => ({
    ...subject,
    chapterCount: getBooks(level, grade, subject.id).flat().length,
  })).filter((subject) => subject.chapterCount > 0 || subject.id === "seni-budaya");
}

export function getSubject(subjectId: string): SubjectInfo | null {
  return SUBJECTS.find((subject) => subject.id === subjectId) ?? null;
}
