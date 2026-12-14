import { createHash } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, exams, questionBank } from "@/lib/db";
import type { GeneratedSoalEssay, GeneratedSoalPG } from "@/lib/gemini";
import { balanceAnswerKeys } from "./generate";
import { selectQuestions, type Candidate } from "./select";

/** The bank must hold this many times the requested questions before it is used, so exams vary. */
export const BANK_MIN_FACTOR = 2;

export interface BankScope {
  jenjang: string;
  kelas: number;
  semester: number;
  mapelId: string;
}

type Stored<T> = Omit<T, "nomor">;

function withoutNomor<T extends { nomor: number }>(q: T): Omit<T, "nomor"> {
  const copy: Partial<T> = { ...q };
  delete copy.nomor;
  return copy as Omit<T, "nomor">;
}

export function fingerprint(pertanyaan: string): string {
  const normalized = pertanyaan.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return createHash("sha1").update(normalized).digest("hex");
}

function scopeWhere(scope: BankScope, tipe: "pg" | "essay") {
  return and(
    eq(questionBank.jenjang, scope.jenjang),
    eq(questionBank.kelas, scope.kelas),
    eq(questionBank.semester, scope.semester),
    eq(questionBank.mapelId, scope.mapelId),
    eq(questionBank.tipe, tipe),
    eq(questionBank.aktif, true)
  );
}

/** How many of the student's most recent exams in this scope count as "already seen". */
const HISTORY_EXAMS = 30;

/** fingerprint -> epoch ms the student last saw that question, for this exact subject and class. */
async function seenBy(userId: string, scope: BankScope, namaMapel: string): Promise<Map<string, number>> {
  const past = await db
    .select({ soalPG: exams.soalPG, soalEssay: exams.soalEssay, createdAt: exams.createdAt })
    .from(exams)
    .where(
      and(
        eq(exams.userId, userId),
        eq(exams.jenjang, scope.jenjang),
        eq(exams.kelas, scope.kelas),
        eq(exams.semester, scope.semester),
        eq(exams.mataPelajaran, namaMapel)
      )
    )
    .orderBy(desc(exams.createdAt))
    .limit(HISTORY_EXAMS);

  const seen = new Map<string, number>();
  for (const exam of past) {
    const at = exam.createdAt.getTime();
    const questions = [...(exam.soalPG as { pertanyaan: string }[]), ...(exam.soalEssay as { pertanyaan: string }[])];
    for (const q of questions) {
      const fp = fingerprint(q.pertanyaan);
      if (at > (seen.get(fp) ?? 0)) seen.set(fp, at);
    }
  }
  return seen;
}

async function pick<T>(
  scope: BankScope,
  tipe: "pg" | "essay",
  n: number,
  seen: Map<string, number>
): Promise<Stored<T>[]> {
  const rows = await db
    .select({
      id: questionBank.id,
      fingerprint: questionBank.fingerprint,
      bab: questionBank.bab,
      useCount: questionBank.useCount,
      soal: questionBank.soal,
    })
    .from(questionBank)
    .where(scopeWhere(scope, tipe));

  const byId = new Map(rows.map((r) => [r.id, r.soal as Stored<T>]));
  const candidates: Candidate[] = rows.map(({ id, fingerprint: fp, bab, useCount }) => ({
    id,
    fingerprint: fp,
    bab,
    useCount,
  }));
  const chosen = selectQuestions(candidates, seen, n);

  if (chosen.length) {
    await db
      .update(questionBank)
      .set({ useCount: sql`${questionBank.useCount} + 1` })
      .where(sql`${questionBank.id} in ${chosen.map((c) => c.id)}`);
  }
  return chosen.map((c) => byId.get(c.id)!);
}

async function count(scope: BankScope, tipe: "pg" | "essay"): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(questionBank)
    .where(scopeWhere(scope, tipe));
  return row?.n ?? 0;
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Builds an exam from stored questions, or returns null when the bank is too small to vary.
 * Signed-in students get questions they have not seen first; guests have no history.
 * Options are reshuffled per exam. The exam row stores the shuffled copy together with its key,
 * so grading, refresh and retake all read the same snapshot.
 */
export async function takeFromBank(
  scope: BankScope,
  namaMapel: string,
  jumlahPG: number,
  jumlahEssay: number,
  userId: string | null
) {
  const [pgCount, essayCount] = await Promise.all([count(scope, "pg"), count(scope, "essay")]);
  if (pgCount < jumlahPG * BANK_MIN_FACTOR || essayCount < jumlahEssay * BANK_MIN_FACTOR) return null;

  const seen = userId ? await seenBy(userId, scope, namaMapel) : new Map<string, number>();
  const [pg, essay] = await Promise.all([
    pick<GeneratedSoalPG>(scope, "pg", jumlahPG, seen),
    pick<GeneratedSoalEssay>(scope, "essay", jumlahEssay, seen),
  ]);
  if (pg.length < jumlahPG || essay.length < jumlahEssay) return null;

  const numberedPG = shuffle(pg).map((q, i) => ({ ...q, nomor: i + 1 })) as GeneratedSoalPG[];
  return {
    pilihanGanda: balanceAnswerKeys(numberedPG),
    essay: shuffle(essay).map((q, i) => ({ ...q, nomor: i + 1 })) as GeneratedSoalEssay[],
  };
}

/** Stores verified questions for reuse. Duplicates are skipped; failures never break the exam. */
export async function saveToBank(
  scope: BankScope,
  pilihanGanda: GeneratedSoalPG[],
  essay: GeneratedSoalEssay[]
): Promise<void> {
  const rows = [
    ...pilihanGanda.map((q) => ({ tipe: "pg", soal: withoutNomor(q), text: q.pertanyaan })),
    ...essay.map((q) => ({ tipe: "essay", soal: withoutNomor(q), text: q.pertanyaan })),
  ].map((r) => ({ ...scope, tipe: r.tipe, soal: r.soal, fingerprint: fingerprint(r.text) }));
  if (!rows.length) return;

  try {
    await db.insert(questionBank).values(rows).onConflictDoNothing();
  } catch (error) {
    console.error("Question bank save failed:", error);
  }
}
