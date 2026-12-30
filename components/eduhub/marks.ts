import { msg } from "@/lib/i18n/translate";
import type { Papers } from "@/components/kertas/parts";
import type { SpriteName } from "@/components/kertas/sprites";

/** Satu pembatas buku di menu. Warnanya juga jadi warna kertas halamannya. */
export interface Mark {
  href: string;
  label: string;
  art: SpriteName;
  color: string;
  ink: string;
  papers: Papers;
  phase: number;
}

const DARK = "#24143F";
const WHITE = "#FFFFFF";

export const MARKS: Mark[] = [
  { href: "/learn", label: msg("Petualangan"), art: "pulauH", color: "#45BBFF", ink: DARK, papers: ["#2F6BFF", "#3D97FF", "#45BBFF"], phase: 0.8 },
  { href: "/learn/library", label: msg("Pustaka"), art: "buku", color: "#FF8A3D", ink: DARK, papers: ["#FF2E63", "#FF5C4D", "#FF8A3D"], phase: 1.7 },
  { href: "/learn/leaderboard", label: msg("Peringkat"), art: "bintangB", color: "#6C35F0", ink: WHITE, papers: ["#FF4F8B", "#A43DF0", "#6C35F0"], phase: 2.3 },
  { href: "/learn/classes", label: msg("Kelas"), art: "rumah", color: "#2BE0BE", ink: DARK, papers: ["#0FA3B1", "#14C4B4", "#2BE0BE"], phase: 2.9 },
  { href: "/settings", label: msg("Profil"), art: "r_lompat", color: "#D61F78", ink: WHITE, papers: ["#FF9A2E", "#FF5FA2", "#D61F78"], phase: 1.1 },
];

export const EXAM_MARK: Mark = { href: "/exam/setup", label: msg("Latihan ujian"), art: "kartu", color: "#FFD23F", ink: DARK, papers: ["#FF7A3D", "#FFA92E", "#FFD23F"], phase: 1.5 };
export const TEACHER_MARK: Mark = { ...EXAM_MARK, href: "/teacher", label: msg("Studio guru"), art: "sekolah", color: "#FFD79A" };
export const ADMIN_MARK: Mark = { ...EXAM_MARK, href: "/admin", label: msg("Superadmin"), art: "peti", color: "#FFF3DC" };

/** Pembatas yang sedang dibuka. Alamat yang paling panjang cocoknya menang. */
export function markFor(pathname: string): Mark {
  if (pathname.startsWith("/exam")) return EXAM_MARK;
  const matches = MARKS.filter((mark) => pathname === mark.href || pathname.startsWith(`${mark.href}/`));
  return matches.sort((a, b) => b.href.length - a.href.length)[0] ?? MARKS[0];
}
