// lib/exam/weak-concepts.ts
// Mengumpulkan konsep dari soal pilihan ganda yang salah. Tanpa I/O.
import { z } from "zod";
import type { ExamHistoryDTO } from "../../types/eduhub.ts";

const gradingSchema = z.object({ pilihanGanda: z.array(z.object({ nomor: z.number(), benar: z.boolean() })) });
const reviewSchema = z.object({ pilihanGanda: z.array(z.object({ nomor: z.number(), konsepTerkait: z.string() })) });

// Isian cadangan dari lib/exam/review.ts saat AI gagal; tidak berguna sebagai bahan evaluasi.
const GENERIC = new Set(["pelajari materi terkait", "pahami konsep dasar", "materi terkait", "konsep dasar"]);
const LIMIT = 6;

export function findWeakConcepts(results: { subject: string; grading: unknown; review: unknown }[]): ExamHistoryDTO["weakConcepts"] {
  const found = new Map<string, ExamHistoryDTO["weakConcepts"][number]>();
  for (const { subject, grading, review } of results) {
    const graded = gradingSchema.safeParse(grading);
    const reviewed = reviewSchema.safeParse(review);
    if (!graded.success || !reviewed.success) continue;
    const wrong = new Set(graded.data.pilihanGanda.filter((item) => !item.benar).map((item) => item.nomor));
    for (const { nomor, konsepTerkait } of reviewed.data.pilihanGanda) {
      const concept = konsepTerkait.trim();
      if (!wrong.has(nomor) || !concept || GENERIC.has(concept.toLowerCase())) continue;
      const key = `${subject}|${concept.toLowerCase()}`;
      const entry = found.get(key) ?? { subject, concept, wrongCount: 0 };
      entry.wrongCount += 1;
      found.set(key, entry);
    }
  }
  return [...found.values()].sort((a, b) => b.wrongCount - a.wrongCount).slice(0, LIMIT);
}
