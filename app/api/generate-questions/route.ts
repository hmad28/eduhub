import { NextRequest, NextResponse } from "next/server";
import { refundEnergy, spendEnergy } from "@/lib/energy";
import { ServiceError } from "@/lib/service-error";
import { readOrStartLearner } from "@/lib/guest/session";
import { createExam, toPublicExam } from "@/lib/exam/store";
import { and, eq } from "drizzle-orm";
import { db, materials } from "@/lib/db";
import { saveToBank, takeFromBank } from "@/lib/exam/bank";
import { generateQuestions } from "@/lib/exam/generate";
import { LIMITS, limitCaller, rateLimit } from "@/lib/rate-limit";
import { MATA_PELAJARAN, EXAM_CONFIG, KELAS_BY_JENJANG } from "@/lib/constants";
import type { Jenjang } from "@/types";

export const maxDuration = 120;
export const dynamic = "force-dynamic";

interface RequestBody {
  jenjang: string;
  kelas: number;
  semester: number;
  mataPelajaran: string;
  jumlahSoalPG?: number;
  jumlahSoalEssay?: number;
  materialId?: string;
}

export async function POST(request: NextRequest) {
  /** Terisi selama energinya sudah dipakai tapi ujiannya belum jadi. */
  let charged: string | null = null;
  try {
    const body: RequestBody = await request.json();
    const {
      jenjang,
      kelas,
      semester,
      mataPelajaran,
      jumlahSoalPG = EXAM_CONFIG.DEFAULT_SOAL_PG,
      jumlahSoalEssay = EXAM_CONFIG.DEFAULT_SOAL_ESSAY,
      materialId,
    } = body;

    if (!jenjang || !kelas || !semester || !mataPelajaran) {
      return NextResponse.json(
        { error: "Data tidak lengkap" },
        { status: 400 }
      );
    }

    const kelasValid = KELAS_BY_JENJANG[jenjang as Jenjang]?.includes(Number(kelas));
    if (!kelasValid || ![1, 2].includes(Number(semester))) {
      return NextResponse.json(
        { error: "Jenjang, kelas, atau semester tidak valid" },
        { status: 400 }
      );
    }

    const mapelInfo = MATA_PELAJARAN.find(
      (m) => m.id === mataPelajaran && m.tersediaUntuk.includes(jenjang as Jenjang)
    );
    if (!mapelInfo) {
      return NextResponse.json(
        { error: "Mata pelajaran tidak valid" },
        { status: 400 }
      );
    }

    // Tamu memakai batas per IP; ujiannya tetap dicatat ke sesi cobanya supaya bisa disimpan setelah masuk.
    const learner = await readOrStartLearner(request);
    const accountId = learner && !learner.isGuest ? learner.userId : null;
    const limited = await limitCaller(request, "generate", accountId);
    if (limited) return limited;

    const finalPGCount = Math.max(
      EXAM_CONFIG.MIN_SOAL_PG,
      Math.min(EXAM_CONFIG.MAX_SOAL_PG, Number(jumlahSoalPG) || EXAM_CONFIG.DEFAULT_SOAL_PG)
    );
    const finalEssayCount = Math.max(
      EXAM_CONFIG.MIN_SOAL_ESSAY,
      Math.min(EXAM_CONFIG.MAX_SOAL_ESSAY, Number(jumlahSoalEssay) || EXAM_CONFIG.DEFAULT_SOAL_ESSAY)
    );

    console.log(`\n${"=".repeat(50)}`);
    let materi: string | undefined;
    if (materialId) {
      if (!accountId) {
        return NextResponse.json({ error: "Silakan login untuk memakai materi" }, { status: 401 });
      }
      const material = await db.query.materials.findFirst({
        where: and(eq(materials.id, String(materialId)), eq(materials.userId, accountId)),
      });
      if (!material) {
        return NextResponse.json({ error: "Materi tidak ditemukan" }, { status: 404 });
      }
      materi = material.textContent;
    }

    const scope = {
      jenjang,
      kelas: Number(kelas),
      semester: Number(semester),
      mapelId: mapelInfo.id,
    };

    // Uploaded material always gets fresh questions; otherwise reuse the bank when it is big enough.
    let exam = materi
      ? null
      : await takeFromBank(scope, mapelInfo.nama, finalPGCount, finalEssayCount, learner?.userId ?? null);
    if (exam) console.log(`[Generate] ${mapelInfo.nama}: served from question bank`);

    if (!exam) {
      // Only real model calls count against the shared Gemini budget.
      const globalLimited = await rateLimit("generate:global", LIMITS.generateGlobal);
      if (globalLimited) return globalLimited;

      // Soal dari materi sendiri selalu disusun AI. Tanpa materi, hasilnya masuk bank soal untuk semua murid, jadi gratis.
      if (materi && accountId) {
        await spendEnergy({ userId: accountId, isGuest: false });
        charged = accountId;
      }
      exam = await generateQuestions({
        jenjang,
        kelas: Number(kelas),
        semester: Number(semester),
        namaMapel: mapelInfo.nama,
        mapelId: mapelInfo.id,
        jumlahPG: finalPGCount,
        jumlahEssay: finalEssayCount,
        materi,
      });
      if (!materi) await saveToBank(scope, exam.pilihanGanda, exam.essay);
    }
    const { pilihanGanda, essay } = exam;

    if (pilihanGanda.length < EXAM_CONFIG.MIN_SOAL_PG || essay.length < EXAM_CONFIG.MIN_SOAL_ESSAY) {
      if (charged) await refundEnergy(charged);
      return NextResponse.json(
        {
          error: `Hanya ${pilihanGanda.length} soal PG dan ${essay.length} soal essay yang berhasil dibuat. Coba lagi.`,
        },
        { status: 502 }
      );
    }

    const created = await createExam({
      userId: learner?.userId ?? null,
      jenjang,
      kelas: Number(kelas),
      semester: Number(semester),
      mataPelajaran: mapelInfo.nama,
      soalPG: pilihanGanda,
      soalEssay: essay,
    });

    // Answer keys stay in the database; the client only gets the questions.
    return NextResponse.json({ success: true, data: toPublicExam(created) });
  } catch (error) {
    if (error instanceof ServiceError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (charged) await refundEnergy(charged).catch(() => {});
    console.error("Generate error:", error);
    return NextResponse.json({ error: "Gagal membuat soal. Coba lagi." }, { status: 500 });
  }
}
