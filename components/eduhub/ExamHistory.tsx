"use client";

import { useState } from "react";
import Link from "next/link";
import type { ExamHistoryDTO, ExamHistoryItemDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import { Loaded, Meter, StateMessage } from "./ui";
import { ExamListSkeleton } from "./PanelLoading";
import { useT } from "@/components/i18n/LocaleProvider";
import { localeTag } from "@/lib/i18n/dates";

const CHART_EXAMS = 10;
const FIRST_ROWS = 8;
const ALL = "semua";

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
    <section className="min-w-0">
      <h2 className="eh-title text-[27px]">{t("Naik turun nilaimu")}</h2>
      <p aria-live="polite" className="text-[#4A4C66]">
        {shown ? `${t(shown.subject)}, ${dateOf(shown.createdAt, true)}: ${shown.score}` : summary}
      </p>
      <div className="relative mt-8 h-[190px] border-b-[1.5px] border-[#A9ABC4]" onPointerLeave={() => setActive(null)}>
        <ul aria-label={t("{length} ujian terakhir, dari yang paling lama", { length: exams.length })} className="flex h-full max-w-[560px] items-end">
          {exams.map((exam, index) => (
            <li key={exam.resultId} className="h-full min-w-0 flex-1">
              <Link
                href={resultHref(exam)}
                aria-label={t("{subject}, {createdAt}, nilai {score}. Buka pembahasan.", { subject: t(exam.subject), createdAt: dateOf(exam.createdAt, true), score: exam.score })}
                onPointerEnter={() => setActive(exam.resultId)}
                onFocus={() => setActive(exam.resultId)}
                onBlur={() => setActive(null)}
                className="flex h-full flex-col items-center justify-end rounded-lg px-[3px] eh-up"
              >
                <span className="relative z-10 rounded bg-white px-0.5 text-base font-black leading-tight">{exam.score}</span>
                <span
                  aria-hidden="true"
                  className="eh-grow block w-full max-w-[34px] rounded-t"
                  style={{ height: Math.max(3, exam.score * 1.6), background: exam.passed ? "#6346D9" : "#A998F5", animationDelay: `${index * 0.05}s` }}
                />
              </Link>
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-[#8587A1]" style={{ bottom: passingScore * 1.6 }} />
      </div>
      <p className="mt-2 text-base text-[#4A4C66]">{t("Garis putus-putus itu batas lulus, {passingScore}.", { passingScore })}</p>
    </section>
  );
}

function ToReview({ data }: { data: ExamHistoryDTO }) {
  const t = useT();
  const subjects = [...data.subjects].sort((a, b) => a.average - b.average);
  return (
    <div className="flex min-w-0 flex-col gap-9">
      <section>
        <h2 className="eh-title text-[27px]">{t("Rata-rata per mapel")}</h2>
        <p className="mb-4 text-[#4A4C66]">{t("Yang paling butuh latihan ada di atas.")}</p>
        <ul className="flex flex-col gap-4">
          {subjects.map((item) => {
            const good = item.average >= data.passingScore;
            return (
              <li key={item.subject}>
                <div className="mb-1.5 flex justify-between gap-3 font-extrabold">
                  <span className="min-w-0 break-words">
                    {t(item.subject)} <span className="font-normal text-[#4A4C66]">{t("{count} ujian", { count: item.count })}</span>
                  </span>
                  <span className={cn("flex-none", good ? "text-[#167A4B]" : "text-[#8B530C]")}>{item.average}</span>
                </div>
                <Meter label={t("Rata-rata {subject}", { subject: t(item.subject) })} value={item.average} max={100} tone={good ? "#3CCB82" : "#F8B83E"} className="!h-3.5" />
              </li>
            );
          })}
        </ul>
      </section>
      {data.weakConcepts.length ? (
        <section>
          <h2 className="eh-title text-[27px]">{t("Yang perlu diulang")}</h2>
          <p className="mb-3 text-[#4A4C66]">{t("Dari soal pilihan ganda yang salah di ujian-ujian terakhirmu.")}</p>
          <ul className="flex flex-col">
            {data.weakConcepts.map((item) => (
              <li key={`${item.subject}-${item.concept}`} className="flex items-center justify-between gap-4 border-t-2 border-[#ECEDF5] py-2.5">
                <span className="min-w-0">
                  <span className="block break-words font-extrabold">{item.concept}</span>
                  <span className="block text-base text-[#4A4C66]">{t(item.subject)}</span>
                </span>
                <span className="flex-none text-base font-extrabold text-[#96203A]">{t("Salah {wrongCount} kali", { wrongCount: item.wrongCount })}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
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
    { label: t("Ujian"), value: data.total },
    { label: t("Rata-rata"), value: data.average },
    { label: t("Lulus"), value: data.passed },
  ];
  return (
    <div className="flex flex-col gap-10">
      <dl className="flex flex-wrap gap-x-6 gap-y-4 rounded-[26px] bg-[#F4F1FF] px-5 py-5 sm:gap-x-14 sm:px-6">
        {stats.map((item) => (
          <div key={item.label} className="flex min-w-0 flex-col-reverse">
            <dt className="text-base text-[#4A4C66]">{item.label}</dt>
            <dd className="eh-title text-[40px] text-[#4830A9]">{item.value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-10">
          {data.subjects.length > 1 ? (
            <label className="-mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="font-extrabold">{t("Tampilkan")}</span>
              <select
                value={subject}
                onChange={(event) => {
                  setSubject(event.target.value);
                  setExpanded(false);
                }}
                className="eh-field !w-auto max-w-full max-sm:!w-full"
              >
                <option value={ALL}>{t("Semua mapel")}</option>
                {data.subjects.map((item) => (
                  <option key={item.subject} value={item.subject}>
                    {t(item.subject)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <ScoreChart key={subject} exams={exams.slice(0, CHART_EXAMS).reverse()} passingScore={data.passingScore} />
          <section>
            <h2 className="eh-title mb-2 text-[27px]">{t("Semua ujianmu")}</h2>
            <ul>
              {rows.map((exam) => (
                <li key={exam.resultId} className="border-t-2 border-[#ECEDF5]">
                  <Link href={resultHref(exam)} className="eh-up eh-slide flex min-h-[72px] items-center gap-4 rounded-xl px-1 py-3 hover:bg-[#F7F7FC]">
                    <span className={cn("eh-title w-[50px] flex-none text-[29px]", exam.passed ? "text-[#167A4B]" : "text-[#96203A]")}>{exam.score}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-black">{t(exam.subject)}</span>
                      <span className="block text-base text-[#4A4C66]">
                        {t("Kelas {grade} {educationLevel}, {createdAt}", { grade: exam.grade, educationLevel: exam.educationLevel, createdAt: dateOf(exam.createdAt, true) })}
                      </span>
                      {exam.questionCount ? (
                        <span className="block text-base text-[#4A4C66]">
                          {t("Pilihan ganda: {correct} dari {questionCount}", { correct: exam.correct, questionCount: exam.questionCount })}
                        </span>
                      ) : null}
                    </span>
                    <span className="flex-none text-base font-black text-[#4830A9] underline underline-offset-4">{t("Bahas")}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {rows.length < exams.length ? (
              <button type="button" onClick={() => setExpanded(true)} className="eh-btn eh-btn-white mt-3 max-sm:w-full">
                {t("Lihat {length} lagi", { length: exams.length - rows.length })}
              </button>
            ) : null}
          </section>
        </div>
        <ToReview data={data} />
      </div>
      <Link href="/exam/setup" className="eh-btn eh-btn-primary self-start max-sm:w-full">
        {t("Kerjakan ujian baru")}
      </Link>
    </div>
  );
}

/** Riwayat ujian di profil: hanya terlihat oleh pemilik akun. */
export function ExamHistory() {
  const t = useT();
  const history = useApi<ExamHistoryDTO>("/me/exams");
  return (
    <Loaded state={history} loading={t("Lagi ambil riwayat ujianmu")} skeleton={<ExamListSkeleton />}>
      {(data) =>
        data.total ? (
          <History data={data} />
        ) : (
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
        )
      }
    </Loaded>
  );
}
