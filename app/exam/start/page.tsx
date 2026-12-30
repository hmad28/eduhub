"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FullScreen } from "@/components/eduhub/FullScreen";
import { FocusSkeleton } from "@/components/eduhub/PanelLoading";
import { Board } from "@/components/kertas/kit";
import { PaperPage } from "@/components/kertas/PaperPage";
import { Fox, type FoxMood, Waiting } from "@/components/eduhub/ui";
import { useT } from "@/components/i18n/LocaleProvider";
import { Sheet } from "@/components/eduhub/Sheet";
import { QuestionSheet, type SheetQuestion } from "@/components/exam/QuestionSheet";
import { SubmitError, useExamStore } from "@/hooks/useExamStore";
import { useTimer } from "@/hooks/useTimer";
import { cn } from "@/lib/utils";

const OPTIONS = ["A", "B", "C", "D", "E"] as const;
const KEY_TONES = ["#FFD23F", "#8FD0FF", "#FF9BC0", "#C9BEFF", "#9FEFC0"];
const PAPERS = ["#2F6BFF", "#3D97FF", "#45BBFF"] as const;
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
      <PaperPage papers={PAPERS} phase={2} bare>
        <Waiting label={t("Membuka soal")} className="flex flex-1 flex-col">
          <FocusSkeleton />
        </Waiting>
      </PaperPage>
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
    <PaperPage papers={PAPERS} phase={2} bare>
      <header className="sticky top-0 z-20 flex items-center gap-2 px-3 pt-3.5 md:gap-5 md:px-[50px] md:pt-[26px] short:md:pt-3">
        <button type="button" onClick={() => setPanel("leave")} aria-label={t("Keluar dari ujian")} className="k-stat flex-none cursor-pointer !px-4 md:!px-[18px]">
          {t("Keluar")}
        </button>
        <p className="min-w-0 flex-1 truncate text-base font-black md:text-xl">
          {t(metadata.mataPelajaran)}
          <span className="max-md:hidden">, {t("kelas {grade}", { grade: metadata.kelas })}</span>
        </p>
        <p
          role="timer"
          aria-label={t("Sisa waktu {time}", { time: formattedTime })}
          className="k-stat flex-none !px-4 tabular-nums md:!px-[18px]"
          style={isDanger ? { background: "#FF4F6D", color: "#24143F" } : isWarning ? { background: "#FFD23F" } : undefined}
        >
          {formattedTime}
        </p>
        <button type="button" onClick={() => setPanel("submit")} className="eh-btn eh-btn-gold eh-btn-sm flex-none max-md:!px-4">
          {t("Kumpulkan")}
        </button>
        <p role="status" className="sr-only">
          {isDanger ? t("Waktunya kurang dari 1 menit.") : isWarning ? t("Waktunya kurang dari 5 menit.") : ""}
        </p>
      </header>

      <div className="mx-auto flex w-full max-w-[1340px] flex-1 items-start gap-[30px] px-3.5 pb-10 pt-5 md:px-[50px] md:pt-9">
        <main className="min-w-0 flex-1">
          <div key={step} ref={topRef} tabIndex={-1} className={cn("flex flex-col gap-[18px] outline-none md:gap-[26px]", moved && "eh-enter")}>
            <div className="flex items-end gap-[22px]">
              <div className="w-[150px] flex-none max-md:hidden">
                <Fox mood={mood} />
              </div>
              <div data-board="1" className="k-card min-w-0 flex-1 p-[18px] md:!rounded-[34px_34px_34px_8px] md:px-9 md:py-7">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 font-black leading-snug text-[#5B2BE0]">
                    {pg ? t("Pilihan ganda") : t("Esai")}, {t("soal {number} dari {total}", { number: step + 1, total })}
                  </p>
                  <button
                    type="button"
                    aria-pressed={current.flagged}
                    onClick={() => toggleTanda(current.key)}
                    className="eh-up min-h-11 flex-none cursor-pointer rounded-[15px] bg-[#EFE8FF] px-4 text-base font-black aria-pressed:bg-[#FF4F6D]"
                  >
                    {current.flagged ? t("Ditandai") : t("Tandai")}
                  </button>
                </div>
                <h1 id="pertanyaan" className="eh-title mt-2.5 whitespace-pre-line break-words text-[clamp(21px,2.2vw,32px)] !leading-[1.25]">
                  {pg ? pg.pertanyaan : esai?.pertanyaan}
                </h1>
              </div>
            </div>

            {pg ? (
              <div role="radiogroup" aria-labelledby="pertanyaan" className="grid gap-3 md:gap-[18px] xl:grid-cols-2">
                {OPTIONS.filter((option) => pg.opsi[option]).map((option, index) => {
                  const on = jawabanPG[pg.nomor] === option;
                  return (
                    <label
                      key={option}
                      data-s={on ? "pilih" : undefined}
                      className="k-answer has-[:focus-visible]:outline has-[:focus-visible]:outline-4 has-[:focus-visible]:outline-offset-[3px] has-[:focus-visible]:outline-[#24143F]"
                    >
                      <input type="radio" name={current.key} value={option} checked={on} onChange={() => setJawabanPG(pg.nomor, option)} className="sr-only" />
                      <span className="k-answer-key" style={{ "--w": KEY_TONES[index] }}>
                        {option}
                      </span>
                      <span className="min-w-0 break-words">{pg.opsi[option]}</span>
                    </label>
                  );
                })}
              </div>
            ) : esai ? (
              <Board>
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
                <p id="panjang" className="mt-2 text-base font-extrabold">
                  {essayText.trim().length >= LONG_ANSWER
                    ? t("{count} karakter", { count: essayText.length })
                    : t("{count} karakter. Jelaskan alasannya juga, biar nilainya lebih bagus.", { count: essayText.length })}
                </p>
              </Board>
            ) : null}
          </div>
        </main>
        <aside aria-label={t("Daftar soal")} className="sticky top-[104px] w-[330px] flex-none max-lg:hidden">
          <Board className="max-h-[calc(100dvh-220px)] overflow-y-auto">{sheet}</Board>
        </aside>
      </div>

      <footer className="sticky bottom-0 z-10 bg-[#24143F] text-white">
        <div className="mx-auto grid max-w-[1340px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-3.5 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3.5 md:px-[50px]">
          <button type="button" onClick={() => goTo(step - 1)} disabled={step === 0} className="eh-btn eh-btn-white justify-self-start max-sm:!px-[18px]">
            {t("Balik")}
          </button>
          <p className="text-center text-lg font-black max-lg:hidden">{t("{answered} dari {total} terjawab", { answered, total })}</p>
          <button type="button" onClick={() => setPanel("list")} aria-label={t("Daftar soal, {answered} dari {total} terjawab", { answered, total })} className="eh-btn !bg-[#8FE3B4] !px-[18px] !text-[#24143F] lg:!hidden">
            {t("{completedNodes} dari {totalRequiredNodes}", { completedNodes: answered, totalRequiredNodes: total })}
          </button>
          <button type="button" onClick={() => (last ? setPanel("submit") : goTo(step + 1))} className={cn("eh-btn justify-self-end max-sm:!px-[18px] md:min-w-[150px]", last ? "eh-btn-gold" : "eh-btn-primary")}>
            {last ? t("Kumpulkan") : t("Lanjut")}
          </button>
        </div>
      </footer>

      {panel === "list" ? (
        <Sheet title={t("Daftar soal")} onClose={() => setPanel(null)}>
          {sheet}
          <button type="button" onClick={() => setPanel("submit")} className="eh-btn eh-btn-gold mt-5 w-full">
            {t("Kumpulkan")}
          </button>
        </Sheet>
      ) : null}
      {panel === "submit" ? (
        <Sheet mood={answered === total ? "celebrate" : "thinking"} title={answered === total ? t("Semua sudah terjawab") : t("Yakin mau dikumpulkan?")} onClose={() => setPanel(null)}>
          <p className="text-center text-[#4B3F6B]">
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
        </Sheet>
      ) : null}
      {panel === "leave" ? (
        <Sheet mood="look" title={t("Mau keluar dulu?")} onClose={() => setPanel(null)}>
          <p className="text-center text-[#4B3F6B]">{t("Jawabanmu tersimpan di tab ini dan bisa dilanjutkan dari halaman Latihan ujian. Waktunya tetap jalan, ya.")}</p>
          <div className="mt-5 flex flex-col gap-3">
            <button type="button" onClick={() => setPanel(null)} className="eh-btn eh-btn-primary w-full">
              {t("Lanjut ngerjain")}
            </button>
            <Link href="/exam/setup" className="eh-btn eh-btn-white w-full">
              {t("Keluar")}
            </Link>
          </div>
        </Sheet>
      ) : null}
    </PaperPage>
  );
}
