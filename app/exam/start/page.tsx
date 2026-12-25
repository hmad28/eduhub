"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Flag, LayoutGrid, X } from "lucide-react";
import { FullScreen } from "@/components/eduhub/FullScreen";
import { FocusSkeleton } from "@/components/eduhub/PanelLoading";
import { Fox, Meter, type FoxMood, Waiting } from "@/components/eduhub/ui";
import { useT } from "@/components/i18n/LocaleProvider";
import { ExamDialog } from "@/components/exam/ExamDialog";
import { QuestionSheet, type SheetQuestion } from "@/components/exam/QuestionSheet";
import { SubmitError, useExamStore } from "@/hooks/useExamStore";
import { useTimer } from "@/hooks/useTimer";
import { cn } from "@/lib/utils";

const OPTIONS = ["A", "B", "C", "D", "E"] as const;
const LONG_ANSWER = 100;
/** Sama dengan batas di server, lib/exam/grading.ts. */
const MAX_ESSAY_CHARS = 5000;

type Panel = "submit" | "list" | "leave" | null;

export default function ExamStartPage() {
  const t = useT();
  const router = useRouter();
  const { examData, jawabanPG, jawabanEssay, ditandai, loadExam, setJawabanPG, setJawabanEssay, toggleTanda, submitExam } = useExamStore();
  const [step, setStep] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [timeUp, setTimeUp] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<{ message: string; closed: boolean } | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const [moved, setMoved] = useState(false);

  const { formattedTime, isWarning, isDanger } = useTimer({
    endsAt: examData ? new Date(examData.expiresAt).getTime() : null,
    onTimeUp: () => setTimeUp(true),
  });

  useEffect(() => {
    if (!loadExam()) router.replace("/exam/setup");
  }, [loadExam, router]);

  // Pindah soal: fokus dan layar ikut ke soal yang baru.
  useEffect(() => {
    if (!moved) return;
    topRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step, moved]);

  async function submit() {
    setPanel(null);
    setFailure(null);
    setSending(true);
    try {
      if (!(await submitExam())) throw new Error("no exam");
      router.push("/exam/result");
    } catch (error) {
      const closed = error instanceof SubmitError && (error.status === 409 || error.status === 410);
      setFailure({ message: closed ? t(error.message) : t("Jawabanmu masih aman di sini. Cek internetmu, lalu kirim lagi."), closed });
      setSending(false);
    }
  }

  // Waktu habis: kumpulkan sendiri. Server cuma memberi kelonggaran sebentar setelah batas waktu.
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  });
  useEffect(() => {
    if (timeUp) void submitRef.current();
  }, [timeUp]);

  useEffect(() => {
    if (!examData || sending) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [examData, sending]);

  if (!examData) {
    return (
      <Waiting label={t("Membuka soal")} className="eh">
        <FocusSkeleton />
      </Waiting>
    );
  }

  if (failure) {
    return (
      <FullScreen
        role="alert"
        mood="encourage"
        title={failure.closed ? t("Ujian ini sudah ditutup") : t("Belum terkirim")}
        action={
          failure.closed ? (
            <Link href="/exam/setup" className="eh-btn eh-btn-primary">
              {t("Mulai ujian baru")}
            </Link>
          ) : (
            <>
              <button type="button" onClick={() => void submit()} className="eh-btn eh-btn-primary">
                {t("Kirim lagi")}
              </button>
              {timeUp ? null : (
                <button type="button" onClick={() => setFailure(null)} className="eh-btn eh-btn-white">
                  {t("Balik ke soal")}
                </button>
              )}
            </>
          )
        }
      >
        {failure.message}
      </FullScreen>
    );
  }

  if (sending || timeUp) {
    return (
      <FullScreen role="status" mood="read" title={timeUp ? t("Waktunya habis") : t("Lagi dinilai")}>
        {timeUp
          ? t("Jawabanmu dikumpulkan otomatis dan lagi dinilai. Jangan tutup halaman ini, ya.")
          : t("Esainya dibaca satu per satu, jadi agak lama. Jangan tutup halaman ini, ya.")}
      </FullScreen>
    );
  }

  const { pilihanGanda, essay, metadata } = examData;
  const total = pilihanGanda.length + essay.length;
  const questions: SheetQuestion[] = [
    ...pilihanGanda.map((soal) => ({ key: `pg-${soal.nomor}`, done: Boolean(jawabanPG[soal.nomor]) })),
    ...essay.map((soal) => ({ key: `essay-${soal.nomor}`, done: Boolean(jawabanEssay[soal.nomor]?.trim()) })),
  ].map((item) => ({ ...item, flagged: ditandai.includes(item.key) }));
  const answered = questions.filter((item) => item.done).length;
  const flagged = questions.filter((item) => item.flagged).length;
  const current = questions[step];
  const pg = step < pilihanGanda.length ? pilihanGanda[step] : null;
  const esai = pg ? null : essay[step - pilihanGanda.length];
  const last = step === total - 1;
  const mood: FoxMood = current.done ? "look" : pg ? "thinking" : "write";

  function goTo(next: number) {
    setMoved(true);
    setPanel(null);
    setStep(next);
  }

  const sheet = <QuestionSheet questions={questions} pgCount={pilihanGanda.length} step={step} onPick={goTo} />;
  const essayText = esai ? (jawabanEssay[esai.nomor] ?? "") : "";

  return (
    <div className="eh flex min-h-dvh flex-col bg-white">
      <header className="sticky top-0 z-20 border-b-[2.5px] border-[#ECEDF5] bg-white">
        <div className="mx-auto flex max-w-[1120px] items-center gap-3 px-4 py-3 md:gap-5 md:px-6">
          <button type="button" onClick={() => setPanel("leave")} aria-label={t("Keluar dari ujian")} className="eh-up grid h-12 w-12 flex-none cursor-pointer place-items-center rounded-[14px] text-[#5A5D75]">
            <X aria-hidden="true" className="h-7 w-7" strokeWidth={3.4} />
          </button>
          <div className="min-w-0 max-md:hidden">
            <p className="eh-title truncate text-xl">{t(metadata.mataPelajaran)}</p>
            <p className="text-base text-[#4A4C66]">{t("Kelas {grade}", { grade: metadata.kelas })}</p>
          </div>
          <Meter label={t("Soal terjawab")} value={answered} max={total} className="!h-5 min-w-0 flex-1" />
          <p
            role="timer"
            aria-label={t("Sisa waktu {time}", { time: formattedTime })}
            className={cn(
              "flex min-h-11 flex-none items-center gap-2 rounded-full px-3.5 text-lg font-black tabular-nums",
              isDanger ? "bg-[#FFE8EC] text-[#96203A]" : isWarning ? "bg-[#FFF1D8] text-[#6E3F05]" : "bg-[#F1F1F8]"
            )}
          >
            <Clock aria-hidden="true" className="h-5 w-5" strokeWidth={2.8} />
            {formattedTime}
          </p>
          <button type="button" onClick={() => setPanel("submit")} className="eh-btn eh-btn-gold eh-btn-sm flex-none max-md:hidden">
            {t("Kumpulkan")}
          </button>
        </div>
        <p role="status" className="sr-only">
          {isDanger ? t("Waktunya kurang dari 1 menit.") : isWarning ? t("Waktunya kurang dari 5 menit.") : ""}
        </p>
      </header>

      <div className="mx-auto flex w-full max-w-[1120px] flex-1 items-start gap-14 px-5 pb-10 pt-7 md:px-6">
        <main className="min-w-0 flex-1 lg:max-w-[720px]">
          <div key={step} ref={topRef} tabIndex={-1} className={cn("flex flex-col gap-6 outline-none", moved && "eh-enter")}>
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 text-[#4A4C66]">
                <span className="font-black text-[#4830A9]">{pg ? t("Pilihan ganda") : t("Esai")}</span>, {t("soal {number} dari {total}", { number: step + 1, total })}
              </p>
              <button
                type="button"
                aria-pressed={current.flagged}
                onClick={() => toggleTanda(current.key)}
                className={cn("eh-up inline-flex min-h-11 flex-none cursor-pointer items-center gap-2 rounded-full px-4 text-base font-black", current.flagged ? "bg-[#F8B83E] text-[#24243A]" : "bg-[#F1F1F8] text-[#4A4C66]")}
              >
                <Flag aria-hidden="true" className="h-5 w-5" strokeWidth={2.8} fill={current.flagged ? "currentColor" : "none"} />
                {current.flagged ? t("Ditandai") : t("Tandai")}
              </button>
            </div>
            <div className="flex items-end gap-3.5">
              <div className="w-[clamp(64px,16vw,112px)] flex-none">
                <Fox mood={mood} />
              </div>
              <div className="relative mb-5 min-w-0 flex-1 rounded-[22px] border-[2.5px] border-[#24243A] px-5 py-[18px]">
                <span aria-hidden="true" className="absolute -left-[11px] bottom-[26px] h-[18px] w-[18px] rotate-45 border-b-[2.5px] border-l-[2.5px] border-[#24243A] bg-white" />
                <h1 id="pertanyaan" className="whitespace-pre-line break-words font-[family-name:inherit] tracking-normal text-[clamp(19px,2.6vw,23px)] font-extrabold leading-snug">
                  {pg ? pg.pertanyaan : esai?.pertanyaan}
                </h1>
              </div>
            </div>

            {pg ? (
              <div role="radiogroup" aria-labelledby="pertanyaan" className="flex flex-col gap-3">
                {OPTIONS.filter((option) => pg.opsi[option]).map((option) => {
                  const on = jawabanPG[pg.nomor] === option;
                  return (
                    <label
                      key={option}
                      data-look={on ? "on" : undefined}
                      className="eh-option has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-offset-[3px] has-[:focus-visible]:outline-[#F8B83E]"
                    >
                      <input type="radio" name={current.key} value={option} checked={on} onChange={() => setJawabanPG(pg.nomor, option)} className="sr-only" />
                      <span className={cn("grid h-9 w-9 flex-none place-items-center rounded-full border-[2.5px] text-base font-black", on ? "border-[#4830A9] bg-[#6346D9] text-white" : "border-[#C9CBDE] text-[#4A4C66]")}>{option}</span>
                      <span className="min-w-0 break-words">{pg.opsi[option]}</span>
                    </label>
                  );
                })}
              </div>
            ) : esai ? (
              <div>
                <textarea
                  aria-labelledby="pertanyaan"
                  aria-describedby="panjang"
                  value={essayText}
                  onChange={(event) => setJawabanEssay(esai.nomor, event.target.value)}
                  rows={8}
                  maxLength={MAX_ESSAY_CHARS}
                  placeholder={t("Tulis jawabanmu di sini")}
                  className="eh-field !min-h-[220px]"
                />
                <p id="panjang" className="mt-1.5 text-base text-[#4A4C66]">
                  {essayText.trim().length >= LONG_ANSWER
                    ? t("{count} karakter", { count: essayText.length })
                    : t("{count} karakter. Jelaskan alasannya juga, biar nilainya lebih bagus.", { count: essayText.length })}
                </p>
              </div>
            ) : null}
          </div>
        </main>
        <aside aria-label={t("Daftar soal")} className="sticky top-[104px] w-[320px] flex-none max-lg:hidden">
          {sheet}
        </aside>
      </div>

      <footer className="sticky bottom-0 z-10 border-t-[2.5px] border-[#DADBEA] bg-white">
        <div className="mx-auto flex max-w-[1120px] items-center gap-3 px-4 pb-5 pt-3.5 md:px-6">
          <div className="flex w-full items-center gap-3 lg:max-w-[720px]">
            <button type="button" onClick={() => goTo(step - 1)} disabled={step === 0} className="eh-btn eh-btn-white max-sm:!px-3.5">
              <ArrowLeft aria-hidden="true" className="h-6 w-6 sm:hidden" strokeWidth={3} />
              <span className="max-sm:sr-only">{t("Balik")}</span>
            </button>
            <button type="button" onClick={() => setPanel("list")} aria-label={t("Daftar soal")} className="eh-btn eh-btn-white !px-4 lg:hidden">
              <LayoutGrid aria-hidden="true" className="h-6 w-6" strokeWidth={2.6} />
              <span aria-hidden="true">
                {answered}/{total}
              </span>
            </button>
            <button type="button" onClick={() => (last ? setPanel("submit") : goTo(step + 1))} className={cn("eh-btn ml-auto flex-1 max-sm:!px-3 sm:max-w-[240px]", last ? "eh-btn-gold" : "eh-btn-primary")}>
              {last ? t("Kumpulkan") : t("Lanjut")}
            </button>
          </div>
        </div>
      </footer>

      {panel === "list" ? (
        <ExamDialog title={t("Daftar soal")} onClose={() => setPanel(null)}>
          {sheet}
          <button type="button" onClick={() => setPanel("submit")} className="eh-btn eh-btn-gold mt-5 w-full">
            {t("Kumpulkan")}
          </button>
        </ExamDialog>
      ) : null}
      {panel === "submit" ? (
        <ExamDialog mood={answered === total ? "celebrate" : "thinking"} title={answered === total ? t("Semua sudah terjawab") : t("Yakin mau dikumpulkan?")} onClose={() => setPanel(null)}>
          <p className="text-center text-[#4A4C66]">
            {answered === total ? t("Setelah dikumpulkan, jawabannya nggak bisa diubah lagi.") : t("Masih ada {count} soal yang kosong. Yang kosong nilainya nol.", { count: total - answered })}
          </p>
          {flagged ? <p className="mt-2 text-center font-extrabold text-[#6E3F05]">{t("{count} soal masih kamu tandai.", { count: flagged })}</p> : null}
          <div className="mt-5 flex flex-col gap-3">
            {answered < total ? (
              <button type="button" onClick={() => goTo(questions.findIndex((item) => !item.done))} className="eh-btn eh-btn-primary w-full">
                {t("Isi yang kosong")}
              </button>
            ) : null}
            <button type="button" onClick={() => void submit()} className={cn("eh-btn w-full", answered === total ? "eh-btn-gold" : "eh-btn-white")}>
              {t("Kumpulkan sekarang")}
            </button>
          </div>
        </ExamDialog>
      ) : null}
      {panel === "leave" ? (
        <ExamDialog mood="look" title={t("Mau keluar dulu?")} onClose={() => setPanel(null)}>
          <p className="text-center text-[#4A4C66]">{t("Jawabanmu tersimpan di tab ini dan bisa dilanjutkan dari halaman Latihan ujian. Waktunya tetap jalan, ya.")}</p>
          <div className="mt-5 flex flex-col gap-3">
            <button type="button" onClick={() => setPanel(null)} className="eh-btn eh-btn-primary w-full">
              {t("Lanjut ngerjain")}
            </button>
            <Link href="/exam/setup" className="eh-btn eh-btn-white w-full">
              {t("Keluar")}
            </Link>
          </div>
        </ExamDialog>
      ) : null}
    </div>
  );
}
