"use client";

import { useState } from "react";
import Link from "next/link";
import type { ExamHistoryDTO, ExamHistoryItemDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import { Board } from "@/components/kertas/kit";
import { SUBJECTS } from "@/lib/subjects";
import { Loaded, Meter, Segmented, StateMessage, SubjectIcon } from "./ui";
import { ExamListSkeleton } from "./PanelLoading";
import { useT } from "@/components/i18n/LocaleProvider";
import { localeTag } from "@/lib/i18n/dates";

const CHART_EXAMS = 10;
const FIRST_ROWS = 8;
const ALL = "semua";
const PX_PER_POINT = 2.1;

const dateOf = (iso: string, withYear = false) =>
  new Date(iso).toLocaleDateString(localeTag(), { day: "numeric", month: "short", year: withYear ? "numeric" : undefined });
const resultHref = (exam: ExamHistoryItemDTO) => `/exam/result?id=${exam.resultId}`;

function ScoreChart({ exams, passingScore }: { exams: ExamHistoryItemDTO[]; passingScore: number }) {
  const t = useT();
  const [active, setActive] = useState<string | null>(null);
  const shown = exams.find((exam) => exam.resultId === active);
  const latest = exams.at(-1);
  const previous = exams.at(-2);
  const change = latest && previous ? latest.score - previous.score : 0;
  const summary = !previous
    ? t("Kerjakan satu ujian lagi buat lihat naik turunnya.")
    : change === 0
      ? t("Nilai terakhirmu sama dengan sebelumnya.")
      : t(change > 0 ? "Nilai terakhirmu naik {points} dari sebelumnya." : "Nilai terakhirmu turun {points} dari sebelumnya.", { points: Math.abs(change) });
  return (
    <Board data-watch="1">
      <h2 className="eh-title text-[30px]">{t("Naik turun nilaimu")}</h2>
      <p aria-live="polite" className="font-extrabold">
        {shown ? `${t(shown.subject)}, ${dateOf(shown.createdAt, true)}: ${shown.score}` : summary}
      </p>
      <div className="relative mt-7 h-[250px] border-b-4 border-[#24143F]" onPointerLeave={() => setActive(null)}>
        <ul aria-label={t("{length} ujian terakhir, dari yang paling lama", { length: exams.length })} className="flex h-full items-end">
          {exams.map((exam, index) => (
            <li key={exam.resultId} className="h-full min-w-0 flex-1">
              <Link
                href={resultHref(exam)}
                aria-label={t("{subject}, {createdAt}, nilai {score}. Buka pembahasan.", { subject: t(exam.subject), createdAt: dateOf(exam.createdAt, true), score: exam.score })}
                onPointerEnter={() => setActive(exam.resultId)}
                onFocus={() => setActive(exam.resultId)}
                onBlur={() => setActive(null)}
                className="flex h-full flex-col items-center justify-end rounded-lg px-[3px]"
              >
                <span className="relative z-10 rounded bg-white px-1 text-base font-black leading-tight">{exam.score}</span>
                <span
                  aria-hidden="true"
                  className="k-grow block w-full max-w-[60px] rounded-[10px_10px_0_0]"
                  style={{ height: Math.max(4, exam.score * PX_PER_POINT), background: exam.passed ? "#D61F78" : "#F39CC6", "--d": `${index * 50}ms` }}
                />
              </Link>
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t-[3px] border-dashed border-[#24143F]" style={{ bottom: passingScore * PX_PER_POINT }} />
      </div>
      <p className="mt-3 text-base">{t("Dari yang paling lama ke yang terbaru. Garis putus-putus itu batas lulus, {passingScore}.", { passingScore })}</p>
    </Board>
  );
}

function ToReview({ data }: { data: ExamHistoryDTO }) {
  const t = useT();
  const subjects = [...data.subjects].sort((a, b) => a.average - b.average);
  return (
    <div className="flex min-w-0 flex-col gap-[26px]">
      {data.weakConcepts.length ? (
        <Board tone="#FFD23F">
          <h2 className="eh-title text-[28px]">{t("Yang perlu diulang")}</h2>
          <p className="mb-2.5 mt-1">{t("Dari soal pilihan ganda yang salah di ujian-ujian terakhirmu.")}</p>
          <ul>
            {data.weakConcepts.map((item) => (
              <li key={`${item.subject}-${item.concept}`} className="flex items-center justify-between gap-4 border-t-[3px] border-[#24143F]/15 py-2.5">
                <span className="min-w-0">
                  <span className="block break-words font-black leading-snug">{item.concept}</span>
                  <span className="block text-[15px]">{t(item.subject)}</span>
                </span>
                <span className="flex-none text-base font-black">{t("Salah {wrongCount} kali", { wrongCount: item.wrongCount })}</span>
              </li>
            ))}
          </ul>
          <Link href="/exam/setup" className="eh-btn eh-btn-ink mt-3 w-full">
            {t("Kerjakan ujian baru")}
          </Link>
        </Board>
      ) : null}
      <Board data-watch="1">
        <h2 className="eh-title text-[28px]">{t("Rata-rata per mapel")}</h2>
        <p className="mt-1">{t("Yang paling butuh latihan ada di atas.")}</p>
        <ul>
          {subjects.map((item) => {
            const good = item.average >= data.passingScore;
            return (
              <li key={item.subject} className="mt-4">
                <div className="mb-1.5 flex justify-between gap-3 font-black">
                  <span className="min-w-0 break-words">
                    {t(item.subject)}, {t("{count} ujian", { count: item.count })}
                  </span>
                  <span className={cn("flex-none", good ? "text-[#167A4B]" : "text-[#B3213F]")}>{item.average}</span>
                </div>
                <Meter label={t("Rata-rata {subject}", { subject: t(item.subject) })} value={item.average} max={100} tone={good ? "#2FC98B" : "#FF7D92"} track="#E6E0F5" className="!h-3.5" />
              </li>
            );
          })}
        </ul>
      </Board>
    </div>
  );
}

function History({ data }: { data: ExamHistoryDTO }) {
  const t = useT();
  const [subject, setSubject] = useState(ALL);
  const [expanded, setExpanded] = useState(false);
  const exams = data.exams.filter((exam) => subject === ALL || exam.subject === subject);
  const rows = expanded ? exams : exams.slice(0, FIRST_ROWS);
  const stats = [
    { label: t("ujian"), value: data.total },
    { label: t("rata-rata"), value: data.average },
    { label: t("lulus"), value: data.passed },
  ];
  return (
    <>
      <dl className="grid grid-cols-3 gap-3 md:gap-[18px]">
        {stats.map((item) => (
          <div key={item.label} data-board="1" className="k-card flex min-w-0 flex-col-reverse items-center px-2 py-4 text-center">
            <dt className="font-black">{item.label}</dt>
            <dd className="eh-title text-[clamp(34px,4vw,54px)] !leading-none">{item.value}</dd>
          </div>
        ))}
      </dl>
      <ScoreChart key={subject} exams={exams.slice(0, CHART_EXAMS).reverse()} passingScore={data.passingScore} />
      <div className="grid items-start gap-[26px] lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <section className="flex min-w-0 flex-col gap-4">
          <h2 className="eh-title text-[30px] md:text-[40px]">{t("Semua ujianmu")}</h2>
          {data.subjects.length > 1 ? (
            <Segmented
              label={t("Saring mapel")}
              value={subject}
              onChange={(value) => {
                setSubject(value);
                setExpanded(false);
              }}
              options={[{ value: ALL, label: t("Semua") }, ...data.subjects.map((item) => ({ value: item.subject, label: t(item.subject) }))]}
              className="md:!rounded-[34px]"
            />
          ) : null}
          <ul className="flex flex-col gap-3.5">
            {rows.map((exam) => (
              <li key={exam.resultId}>
                <Link href={resultHref(exam)} data-board="1" className="k-card eh-up flex min-h-[84px] items-center gap-3.5 px-4 py-3 md:gap-5">
                  <span className="eh-title grid h-[58px] w-[64px] flex-none place-items-center rounded-2xl text-[32px]" style={{ background: exam.passed ? "#BFF0D2" : "#FFD3DA" }}>
                    {exam.score}
                  </span>
                  <span className="max-sm:hidden">
                    <SubjectIcon id={SUBJECTS.find((item) => item.name === exam.subject)?.id ?? ""} size={48} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="eh-title block break-words text-[21px]">{t(exam.subject)}</span>
                    <span className="block text-base leading-snug">
                      {t("Kelas {grade} {educationLevel}, {createdAt}", { grade: exam.grade, educationLevel: exam.educationLevel, createdAt: dateOf(exam.createdAt, true) })}
                      {exam.questionCount ? <span className="block">{t("Pilihan ganda: {correct} dari {questionCount}", { correct: exam.correct, questionCount: exam.questionCount })}</span> : null}
                    </span>
                  </span>
                  <span className="flex-none font-black text-[#5B2BE0]">{t("Bahas")}</span>
                </Link>
              </li>
            ))}
          </ul>
          {rows.length < exams.length ? (
            <button type="button" onClick={() => setExpanded(true)} className="eh-btn eh-btn-white self-center max-sm:w-full">
              {t("Tampilkan {length} lagi", { length: exams.length - rows.length })}
            </button>
          ) : null}
        </section>
        <ToReview data={data} />
      </div>
    </>
  );
}

/** Riwayat ujian di profil: hanya terlihat oleh pemilik akun. */
export function ExamHistory() {
  const t = useT();
  const history = useApi<ExamHistoryDTO>("/me/exams");
  return (
    <Loaded state={history} loading={t("Lagi ambil riwayat ujianmu")} skeleton={<Board><ExamListSkeleton /></Board>}>
      {(data) =>
        data.total ? (
          <History data={data} />
        ) : (
          <Board>
          <StateMessage
            mood="encourage"
            title={t("Belum ada ujian")}
            action={
              <Link href="/exam/setup" className="eh-btn eh-btn-primary">
                {t("Kerjakan ujian pertama")}
              </Link>
            }
          >
            {t("Habis latihan ujian, nilai dan bagian yang perlu diulang muncul di sini.")}
          </StateMessage>
          </Board>
        )
      }
    </Loaded>
  );
}
