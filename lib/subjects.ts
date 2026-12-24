// lib/subjects.ts
// Nama dan warna mapel. Dipisah dari kurikulum supaya aman dipakai di browser.
import type { AdventureThemeId } from "@/types/eduhub";

export interface SubjectInfo {
  id: string;
  name: string;
  /** Warna latar muda untuk judul mapel. */
  tint: string;
  theme: AdventureThemeId;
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

export const SUBJECTS: SubjectInfo[] = [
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
