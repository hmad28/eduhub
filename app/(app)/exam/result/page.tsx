"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Printer, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Burst } from "@/components/eduhub/Confetti";
import { ResultSkeleton } from "@/components/eduhub/PanelLoading";
import { SaveCard } from "@/components/eduhub/guest";
import { useViewer } from "@/components/eduhub/Viewer";
import { Logo } from "@/components/eduhub/Logo";
import { Reveal } from "@/components/eduhub/Reveal";
import { Fox, FormError, Segmented, Waiting } from "@/components/eduhub/ui";
import { ReviewEssay, ReviewPG } from "@/components/exam/ReviewItem";
import { useT } from "@/components/i18n/LocaleProvider";
import { useCountUp } from "@/hooks/eduhub/useCountUp";
import { EXAM_CONFIG } from "@/lib/constants";
import { localeTag } from "@/lib/i18n/dates";
import { SITE_URL } from "@/lib/site";
import type { ExamResult } from "@/types/result";

type Kind = "pg" | "essay";
type Filter = "all" | "wrong" | "right";

const RING = 2 * Math.PI * 54;

function ScoreRing({ score, passed }: { score: number; passed: boolean }) {
  const t = useT();
  const shown = Math.min(score, useCountUp(score));
  return (
    <div className="relative w-[clamp(150px,40vw,196px)] flex-none">
      <svg aria-hidden="true" viewBox="0 0 128 128" className="block w-full -rotate-90">
        <circle cx="64" cy="64" r="54" fill="#fff" stroke="#24243A" strokeWidth="19" />
        <circle cx="64" cy="64" r="54" fill="none" stroke="#DCD4FB" strokeWidth="14" />
        <circle
          cx="64"
          cy="64"
          r="54"
          fill="none"
          stroke={passed ? "#3CCB82" : "#F8B83E"}
          strokeWidth="14"
          strokeLinecap={shown ? "round" : "butt"}
          strokeDasharray={`${(shown / 100) * RING} ${RING}`}
          className="transition-[stroke-dasharray] duration-200"
        />
      </svg>
      <p className="absolute inset-0 flex flex-col items-center justify-center text-[#24243A]">
        <span className="sr-only">{t("Nilaimu {score} dari 100", { score })}</span>
        <span aria-hidden="true" className="eh-title text-[clamp(48px,13vw,66px)] !leading-none">
          {shown}
        </span>
        <span aria-hidden="true" className="text-base text-[#4A4C66]">
          {t("dari 100")}
        </span>
      </p>
    </div>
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
      <Waiting label={t("Membuka hasil")}>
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

  const facts = [
    ...(totalPG ? [{ label: t("pilihan ganda tepat"), value: `${ringkasan.benarPG}/${totalPG}`, tone: "text-[#167A4B]" }] : []),
    ...(totalEssay ? [{ label: t("rata-rata esai"), value: String(Math.round(ringkasan.nilaiEssay)), tone: "text-[#4830A9]" }] : []),
    { label: t("nilai lulus"), value: String(EXAM_CONFIG.PASSING_GRADE), tone: "text-[#8B530C]" },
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
    <div className="eh eh-panel bg-white pb-16">
      <section className="relative overflow-hidden bg-[#6346D9] text-white print:bg-white print:text-[#24243A]">
        <Image src="/eduhub/finish-sky.svg" alt="" width={1280} height={820} unoptimized className="absolute inset-0 h-full w-full object-cover print:hidden" />
        <div className="relative mx-auto max-w-[980px] px-5 pb-[76px] pt-4 md:px-7">
          <div className="flex items-center justify-between gap-4 print:hidden">
            <Link href={back.href} className={cn("eh-up inline-flex min-h-11 items-center gap-1.5 font-extrabold", viewer !== "none" && "max-md:hidden")}>
              <ArrowLeft aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
              {back.label}
            </Link>
            {viewer === "none" ? (
              <Link href="/" aria-label={t("EduHub, beranda")} className="flex min-h-11 items-center">
                <Logo size={32} tone="onDark" />
              </Link>
            ) : null}
          </div>
          <div data-scene className="mt-5 flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
            <div className="flex items-end">
              <Reveal now from="pop" className="relative z-10">
                <ScoreRing score={score} passed={passed} />
              </Reveal>
              <div className="relative -ml-5 w-[clamp(96px,26vw,136px)] flex-none print:hidden">
                {passed ? <Burst /> : null}
                <Reveal now from="drop" delay={0.3}>
                  <Fox mood={passed ? "celebrate" : "encourage"} />
                </Reveal>
              </div>
            </div>
            <div className="min-w-0 flex-[1_1_320px] max-md:text-center">
              <h1 className="eh-title text-[clamp(38px,6vw,56px)] !leading-[1.02]">{passed ? t("Lulus, mantap!") : t("Belum lulus, yuk ulang")}</h1>
              <p className="mt-2 text-balance text-[19px]">
                {t("{subject}, kelas {grade}, semester {semester}", { subject, grade: metadata.kelas, semester: metadata.semester })}
              </p>
              <p className="text-[#E2DBFF] print:text-inherit">
                {new Date(metadata.tanggalGenerate).toLocaleDateString(localeTag(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
              <div className="mt-5 flex flex-wrap gap-3.5 max-md:justify-center print:hidden">
                <button type="button" disabled={busy} onClick={() => void retry()} className="eh-btn eh-btn-gold max-sm:w-full">
                  {busy ? t("Menyiapkan soal") : t("Ulangi ujian ini")}
                </button>
                <Link href="/exam/setup" className="eh-btn eh-btn-white max-sm:w-full">
                  {t("Ujian baru")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="relative mx-auto max-w-[980px] px-5 md:px-7">
        <dl className="-mt-10 flex divide-x-[2.5px] divide-[#ECEDF5] rounded-3xl border-[2.5px] border-[#24243A] bg-white shadow-[0_6px_0_#24243A] print:mt-0 print:shadow-none">
          {facts.map((fact) => (
            <div key={fact.label} className="flex min-w-0 flex-1 flex-col-reverse justify-end px-2 py-4 text-center">
              <dt className="text-base leading-tight text-[#4A4C66]">{fact.label}</dt>
              <dd className={`eh-title text-[clamp(26px,7.5vw,38px)] !leading-none ${fact.tone}`}>{fact.value}</dd>
            </div>
          ))}
        </dl>
        <FormError>{error}</FormError>
        {viewer === "account" ? null : (
          <SaveCard title={t("Simpan nilai ini?")} next="/settings?tab=ujian" className="mt-6 print:hidden">
            {t("Kamu belum punya akun. Masuk biar nilainya masuk ke riwayat ujianmu.")}
          </SaveCard>
        )}

        <div className="mt-11 flex flex-wrap items-start gap-x-14 gap-y-11">
          <section aria-labelledby="pembahasan" className="min-w-0 flex-[999_1_520px]">
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <h2 id="pembahasan" className="eh-title text-[31px]">
                {t("Pembahasan")}
              </h2>
              <button type="button" onClick={() => setOpen(allOpen ? new Set() : new Set(rows.map((row) => row.key)))} disabled={!rows.length} className="eh-link min-h-11 cursor-pointer print:hidden">
                {allOpen ? t("Tutup semua") : t("Buka semua")}
              </button>
            </div>
            <div className="mb-3 mt-3 flex flex-wrap gap-3 print:hidden">
              {totalPG && totalEssay ? (
                <Segmented
                  label={t("Bentuk soal")}
                  value={kind}
                  onChange={setKind}
                  options={[
                    { value: "pg", label: t("Pilihan ganda") },
                    { value: "essay", label: t("Esai") },
                  ]}
                />
              ) : null}
              {kind === "pg" ? (
                <Segmented
                  label={t("Saring jawaban")}
                  value={filter}
                  onChange={setFilter}
                  options={[
                    { value: "all", label: t("Semua") },
                    { value: "wrong", label: t("Salah") },
                    { value: "right", label: t("Benar") },
                  ]}
                />
              ) : null}
            </div>
            {rows.length ? (
              rows.map((row) => {
                const props = { result, index: row.index, open: open.has(row.key), onToggle: (value: boolean) => setRow(row.key, value) };
                return kind === "pg" ? <ReviewPG key={row.key} {...props} /> : <ReviewEssay key={row.key} {...props} />;
              })
            ) : (
              <p className="py-8 text-[#4A4C66]">{filter === "wrong" ? t("Nggak ada yang salah. Keren!") : t("Belum ada yang tepat di sini. Baca pembahasannya, terus coba lagi.")}</p>
            )}
          </section>

          <aside className="flex min-w-0 flex-[1_1_280px] flex-col gap-9">
            {pembahasan.saranBelajar?.length ? (
              <section className="rounded-3xl bg-[#FFF1D8] px-6 py-5">
                <h2 className="eh-title text-[25px]">{t("Yang perlu kamu ulang")}</h2>
                <ul className="mt-2 flex flex-col gap-2.5 text-[#3A3B57]">
                  {pembahasan.saranBelajar.map((saran) => (
                    <li key={saran} className="border-t-2 border-[#F3DDB3] pt-2.5 first:border-0 first:pt-0">
                      {saran}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <section className="flex flex-col gap-3 print:hidden">
              <button type="button" onClick={() => void share()} className="eh-btn eh-btn-white w-full">
                <Share2 aria-hidden="true" className="h-5 w-5" strokeWidth={2.8} />
                {t("Bagikan nilai")}
              </button>
              <button type="button" onClick={print} className="eh-btn eh-btn-white w-full">
                <Printer aria-hidden="true" className="h-5 w-5" strokeWidth={2.8} />
                {t("Cetak pembahasan")}
              </button>
              <p role="status" className="text-center text-base text-[#4A4C66]">
                {note}
              </p>
            </section>
            <p className="text-base text-[#4A4C66]">{t("Soal, nilai esai, dan pembahasannya dibuat AI. Kalau ada yang aneh, cek lagi ke buku atau gurumu.")}</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
