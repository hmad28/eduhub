"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { ResultSkeleton } from "@/components/eduhub/PanelLoading";
import { SaveCard } from "@/components/eduhub/guest";
import { useViewer } from "@/components/eduhub/Viewer";
import { FormError, Segmented, Waiting } from "@/components/eduhub/ui";
import { Board, PAGE } from "@/components/kertas/kit";
import { Cut, Diorama, Prop } from "@/components/kertas/parts";
import { ReviewEssay, ReviewPG } from "@/components/exam/ReviewItem";
import { useT } from "@/components/i18n/LocaleProvider";
import { useCountUp } from "@/hooks/eduhub/useCountUp";
import { EXAM_CONFIG } from "@/lib/constants";
import { localeTag } from "@/lib/i18n/dates";
import { SITE_URL } from "@/lib/site";
import type { ExamResult } from "@/types/result";

type Kind = "pg" | "essay";
type Filter = "all" | "wrong" | "right";

/** Kartu nilai yang angkanya naik dari nol. */
function ScoreCard({ score, passed }: { score: number; passed: boolean }) {
  const t = useT();
  const shown = Math.min(score, useCountUp(score));
  return (
    <p data-board="1" className="k-card flex-none -rotate-6 border-[10px] !bg-white px-6 pb-4 pt-5 text-center" style={{ borderColor: passed ? "#5B2BE0" : "#FF4F6D", color: passed ? "#5B2BE0" : "#B3213F" }}>
      <span className="sr-only">{t("Nilaimu {score} dari 100", { score })}</span>
      <span aria-hidden="true" className="eh-title block min-w-[1.3em] text-[clamp(72px,8vw,118px)] !leading-[.85]">
        {shown}
      </span>
      <span aria-hidden="true" className="font-black text-[#24143F]">
        {t("dari 100")}
      </span>
    </p>
  );
}

export default function ExamResultPage() {
  const t = useT();
  const router = useRouter();
  const viewer = useViewer();
  const [result, setResult] = useState<ExamResult | null>(null);
  const [kind, setKind] = useState<Kind>("pg");
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  // Hasil yang baru dikumpulkan ada di sessionStorage; hasil lama diambil lewat ?id= dari riwayat.
  useEffect(() => {
    let active = true;
    const id = new URLSearchParams(window.location.search).get("id");
    const load = async () => {
      if (!id) return JSON.parse(sessionStorage.getItem("examResult") || "null") as ExamResult | null;
      const response = await fetch(`/api/results/${encodeURIComponent(id)}`);
      return response.ok ? ((await response.json()).data as ExamResult) : null;
    };
    load()
      .catch(() => null)
      .then((data) => {
        if (!active) return;
        if (!data) return router.replace(id ? "/settings?tab=ujian" : "/exam/setup");
        setResult(data);
        if (!data.examData.pilihanGanda.length) setKind("essay");
      });
    return () => {
      active = false;
    };
  }, [router]);

  if (!result) {
    return (
      <Waiting label={t("Membuka hasil")} className={PAGE}>
        <ResultSkeleton />
      </Waiting>
    );
  }

  const { examData, penilaian, pembahasan } = result;
  const { ringkasan } = penilaian;
  const { metadata } = examData;
  const score = Math.round(ringkasan.nilaiTotal);
  const passed = ringkasan.status === "LULUS";
  const totalPG = examData.pilihanGanda.length;
  const totalEssay = examData.essay.length;
  const subject = t(metadata.mataPelajaran);

  const rows =
    kind === "essay"
      ? examData.essay.map((soal, index) => ({ key: `essay-${soal.nomor}`, index }))
      : examData.pilihanGanda
          .map((soal, index) => ({ key: `pg-${soal.nomor}`, index, right: penilaian.pilihanGanda[index]?.benar ?? false }))
          .filter((row) => filter === "all" || row.right === (filter === "right"));
  const allOpen = rows.length > 0 && rows.every((row) => open.has(row.key));
  const setRow = (key: string, value: boolean) =>
    setOpen((old) => {
      if (old.has(key) === value) return old;
      const next = new Set(old);
      if (value) next.add(key);
      else next.delete(key);
      return next;
    });

  const right = penilaian.pilihanGanda.filter((item) => item.benar).length;
  const facts = [
    ...(totalPG ? [{ label: t("pilihan ganda tepat"), value: `${ringkasan.benarPG}/${totalPG}`, tone: "#167A4B" }] : []),
    ...(totalEssay ? [{ label: t("rata-rata esai"), value: String(Math.round(ringkasan.nilaiEssay)), tone: "#8A5200" }] : []),
    { label: t("batas lulus"), value: String(EXAM_CONFIG.PASSING_GRADE), tone: "#5B2BE0" },
  ];

  // Ujian yang sudah dikumpulkan terkunci, jadi mengulang membuat percobaan baru dengan soal yang sama.
  async function retry() {
    if (!result) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/exams/${result.examId}/retake`, { method: "POST" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      sessionStorage.setItem("examData", JSON.stringify(body.data));
      sessionStorage.removeItem("examResult");
      sessionStorage.removeItem("examAnswers");
      router.push("/exam/start");
    } catch (failure) {
      setError(failure instanceof Error && failure.message ? t(failure.message) : t("Belum bisa diulang. Coba lagi."));
      setBusy(false);
    }
  }

  async function share() {
    const text = t("Aku dapat nilai {score} di latihan ujian {subject} di EduHub.", { score, subject });
    try {
      if (navigator.share) return await navigator.share({ text, url: SITE_URL });
      await navigator.clipboard.writeText(`${text} ${SITE_URL}`);
      setNote(t("Teksnya sudah disalin. Tinggal tempel."));
    } catch {
      // Jendela berbagi ditutup.
    }
  }

  function print() {
    setOpen(new Set(rows.map((row) => row.key)));
    setTimeout(() => window.print(), 100);
  }

  const back = viewer === "account" ? { href: "/settings?tab=ujian", label: t("Riwayat ujian") } : { href: "/exam/setup", label: t("Latihan ujian") };

  return (
    <div className={cn("eh", PAGE)}>
      <Link href={back.href} className={cn("k-stat self-start !px-5 print:!hidden", viewer !== "none" && "max-md:!hidden")}>
        {back.label}
      </Link>
      <div data-watch="1" className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-5 md:gap-8">
            <ScoreCard score={score} passed={passed} />
            <h1 className="eh-title text-[clamp(36px,5vw,72px)] !leading-none">{passed ? t("Lulus, mantap!") : t("Belum lulus, yuk ulang")}</h1>
          </div>
          <p className="mb-4 mt-6 text-lg font-extrabold leading-snug md:text-xl">
            {t("{subject}, kelas {grade}, semester {semester}", { subject, grade: metadata.kelas, semester: metadata.semester })}.{" "}
            {new Date(metadata.tanggalGenerate).toLocaleDateString(localeTag(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}.
          </p>
          <div className="flex flex-wrap gap-3.5 print:hidden">
            <Link href="/exam/setup" className="eh-btn eh-btn-primary">
              {t("Ujian baru")}
            </Link>
            <button type="button" disabled={busy} onClick={() => void retry()} className="eh-btn eh-btn-white">
              {busy ? t("Menyiapkan soal") : t("Ulangi ujian ini")}
            </button>
          </div>
          <FormError>{error}</FormError>
        </div>
        <div className="mx-auto w-[min(330px,84vw)] flex-none print:hidden lg:w-[min(430px,34vw)]">
          <Diorama width="100%" ratio="1 / .82">
            <Prop name="pulauH" size={100} x={50} bottom={0} z={-40} />
            <Prop name="merahputih" size={16} x={16} bottom={42} z={-10} delay={150} />
            <Prop name="balon" size={15} x={86} bottom={46} z={-10} delay={250} />
            <Prop name={passed ? "r_joget" : "r_ajar"} size={40} x={50} bottom={38} z={40} delay={350} />
            <Prop name="bunga" size={7} x={88} bottom={36} z={50} delay={450} />
          </Diorama>
        </div>
      </div>
      <dl className="grid auto-cols-fr grid-flow-col gap-3 md:gap-4">
        {facts.map((fact) => (
          <div key={fact.label} data-board="1" className="k-card flex min-w-0 flex-col-reverse justify-end px-2 py-4 text-center">
            <dt className="font-black leading-tight">{fact.label}</dt>
            <dd className="eh-title text-[clamp(28px,3.6vw,48px)] !leading-none" style={{ color: fact.tone }}>
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>
      {viewer === "account" ? null : (
        <SaveCard title={t("Simpan nilai ini?")} next="/settings?tab=ujian" className="!bg-white print:hidden">
          {t("Kamu belum punya akun. Masuk biar nilainya masuk ke riwayat ujianmu.")}
        </SaveCard>
      )}

      <section aria-labelledby="pembahasan" className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 id="pembahasan" className="eh-title text-[34px] md:text-[44px]">
            {t("Pembahasan")}
          </h2>
          {totalPG && totalEssay ? (
            <Segmented
              label={t("Bentuk soal")}
              value={kind}
              onChange={setKind}
              className="print:hidden"
              options={[
                { value: "pg", label: t("Pilihan ganda") },
                { value: "essay", label: t("Esai") },
              ]}
            />
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 print:hidden">
          {kind === "pg" ? (
            <Segmented
              label={t("Saring jawaban")}
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: t("Semua") },
                { value: "wrong", label: t("Salah {count}", { count: totalPG - right }) },
                { value: "right", label: t("Benar {count}", { count: right }) },
              ]}
            />
          ) : null}
          <button type="button" onClick={() => setOpen(allOpen ? new Set() : new Set(rows.map((row) => row.key)))} disabled={!rows.length} className="min-h-11 cursor-pointer font-black underline underline-offset-4">
            {allOpen ? t("Tutup semua") : t("Buka semua")}
          </button>
        </div>
        {rows.length ? (
          rows.map((row) => {
            const props = { result, index: row.index, open: open.has(row.key), onToggle: (value: boolean) => setRow(row.key, value) };
            return kind === "pg" ? <ReviewPG key={row.key} {...props} /> : <ReviewEssay key={row.key} {...props} />;
          })
        ) : (
          <Board>
            <p className="text-lg font-extrabold">{filter === "wrong" ? t("Nggak ada yang salah. Keren!") : t("Belum ada yang tepat di sini. Baca pembahasannya, terus coba lagi.")}</p>
          </Board>
        )}
      </section>

      {pembahasan.saranBelajar?.length ? (
        <Board tone="#CFEFFF" className="flex flex-col items-center gap-x-8 gap-y-3 sm:flex-row">
          <div className="w-[130px] flex-none print:hidden md:w-[170px]">
            <Cut name="r_ajar" width="100%" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="eh-title text-[32px]">{t("Yang perlu kamu ulang")}</h2>
            <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-lg leading-snug">
              {pembahasan.saranBelajar.map((saran) => (
                <li key={saran}>{saran}</li>
              ))}
            </ul>
          </div>
        </Board>
      ) : null}
      <div className="flex flex-wrap items-center gap-3.5 print:hidden">
        <button type="button" onClick={() => void share()} className="eh-btn eh-btn-white max-sm:w-full">
          {t("Bagikan nilai")}
        </button>
        <button type="button" onClick={print} className="eh-btn eh-btn-white max-sm:w-full">
          {t("Cetak pembahasan")}
        </button>
        <p role="status" className="font-black">
          {note}
        </p>
      </div>
      <p className="font-extrabold">{t("Soal, nilai esai, dan pembahasannya dibuat AI. Kalau ada yang aneh, cek lagi ke buku atau gurumu.")}</p>
    </div>
  );
}
