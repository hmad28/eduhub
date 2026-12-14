import data from "@/data/kurikulum.json";

export interface Bab {
  judul: string;
  subtopik: string[];
}

interface Buku {
  buku: string;
  bab: Bab[];
}

// Built offline by scripts/build-kurikulum.mjs from the Kemdikbud Kurikulum Merdeka textbooks.
const PETA = data as Record<string, Buku[]>;

/**
 * Chapters of the official textbook(s) for this jenjang/kelas/subject that fall in the semester.
 * The books are not split by semester, so the first half of the chapters is semester 1 and the
 * rest semester 2. That matches most schools but is an approximation. Returns null when no book
 * is known, in which case the caller falls back to the model's own knowledge.
 */
export function babUntukSemester(
  jenjang: string,
  kelas: number,
  mapelId: string,
  semester: number
): Bab[] | null {
  const buku = PETA[`${jenjang}|${kelas}|${mapelId}`];
  if (!buku?.length) return null;

  const bab = buku.flatMap((b) => {
    const half = Math.ceil(b.bab.length / 2);
    return semester === 1 ? b.bab.slice(0, half) : b.bab.slice(half);
  });
  return bab.length ? bab : null;
}

/** Splits chapters into `parts` contiguous groups so parallel batches cover different chapters. */
export function splitBab(bab: Bab[], parts: number): Bab[][] {
  const size = Math.max(1, Math.ceil(bab.length / parts));
  return Array.from({ length: parts }, (_, i) => {
    const slice = bab.slice(i * size, (i + 1) * size);
    // More batches than chapters: reuse chapters instead of leaving a batch empty.
    return slice.length ? slice : [bab[i % bab.length]];
  });
}

export function formatBab(bab: Bab[]): string {
  return bab
    .map((b) => `- ${b.judul}${b.subtopik.length ? `: ${b.subtopik.join("; ")}` : ""}`)
    .join("\n");
}
