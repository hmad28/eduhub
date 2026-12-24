"use client";

import { useState } from "react";
import Link from "next/link";
import type { ExamHistoryDTO, ExamHistoryItemDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import { Loaded, Meter, StateMessage } from "./ui";

const CHART_EXAMS = 10;
const FIRST_ROWS = 8;
const ALL = "semua";

const dateOf = (iso: string, withYear = false) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: withYear ? "numeric" : undefined });
const resultHref = (exam: ExamHistoryItemDTO) => `/exam/result?id=${exam.resultId}`;

function ScoreChart({ exams, passingScore }: { exams: ExamHistoryItemDTO[]; passingScore: number }) {
  const [active, setActive] = useState<string | null>(null);
  const shown = exams.find((exam) => exam.resultId === active);
  const latest = exams.at(-1);
  const previous = exams.at(-2);
  const change = latest && previous ? latest.score - previous.score : 0;
  const summary = !previous
    ? "Kerjakan satu ujian lagi buat lihat naik turunnya."
    : change === 0
      ? "Nilai terakhirmu sama dengan sebelumnya."
      : `Nilai terakhirmu ${change > 0 ? "naik" : "turun"} ${Math.abs(change)} dari sebelumnya.`;
  return (
    <section className="min-w-0">
      <h2 className="eh-title text-[27px]">Naik turun nilaimu</h2>
      <p aria-live="polite" className="text-[#4A4C66]">
        {shown ? `${shown.subject}, ${dateOf(shown.createdAt, true)}: ${shown.score}` : summary}
      </p>
      <div className="relative mt-8 h-[190px] border-b-[1.5px] border-[#A9ABC4]" onPointerLeave={() => setActive(null)}>
        <ul aria-label={`${exams.length} ujian terakhir, dari yang paling lama`} className="flex h-full max-w-[560px] items-end">
          {exams.map((exam, index) => (
            <li key={exam.resultId} className="h-full min-w-0 flex-1">
              <Link
                href={resultHref(exam)}
                aria-label={`${exam.subject}, ${dateOf(exam.createdAt, true)}, nilai ${exam.score}. Buka pembahasan.`}
                onPointerEnter={() => setActive(exam.resultId)}
                onFocus={() => setActive(exam.resultId)}
                onBlur={() => setActive(null)}
                className="flex h-full flex-col items-center justify-end rounded-lg px-[3px] hover:opacity-80"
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
      <p className="mt-2 text-base text-[#4A4C66]">Garis putus-putus itu batas lulus, {passingScore}.</p>
    </section>
  );
}

function ToReview({ data }: { data: ExamHistoryDTO }) {
  const subjects = [...data.subjects].sort((a, b) => a.average - b.average);
  return (
    <div className="flex min-w-0 flex-col gap-9">
      <section>
        <h2 className="eh-title text-[27px]">Rata-rata per mapel</h2>
        <p className="mb-4 text-[#4A4C66]">Yang paling butuh latihan ada di atas.</p>
        <ul className="flex flex-col gap-4">
          {subjects.map((item) => {
            const good = item.average >= data.passingScore;
            return (
              <li key={item.subject}>
                <div className="mb-1.5 flex justify-between gap-3 font-extrabold">
                  <span className="min-w-0 break-words">
                    {item.subject} <span className="font-normal text-[#4A4C66]">{item.count} ujian</span>
                  </span>
                  <span className={cn("flex-none", good ? "text-[#167A4B]" : "text-[#8B530C]")}>{item.average}</span>
                </div>
                <Meter label={`Rata-rata ${item.subject}`} value={item.average} max={100} tone={good ? "#3CCB82" : "#F8B83E"} className="!h-3.5" />
              </li>
            );
          })}
        </ul>
      </section>
      {data.weakConcepts.length ? (
        <section>
          <h2 className="eh-title text-[27px]">Yang perlu diulang</h2>
          <p className="mb-3 text-[#4A4C66]">Dari soal pilihan ganda yang salah di ujian-ujian terakhirmu.</p>
          <ul className="flex flex-col">
            {data.weakConcepts.map((item) => (
              <li key={`${item.subject}-${item.concept}`} className="flex items-center justify-between gap-4 border-t-2 border-[#ECEDF5] py-2.5">
                <span className="min-w-0">
                  <span className="block break-words font-extrabold">{item.concept}</span>
                  <span className="block text-base text-[#4A4C66]">{item.subject}</span>
                </span>
                <span className="flex-none text-base font-extrabold text-[#96203A]">Salah {item.wrongCount} kali</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function History({ data }: { data: ExamHistoryDTO }) {
  const [subject, setSubject] = useState(ALL);
  const [expanded, setExpanded] = useState(false);
  const exams = data.exams.filter((exam) => subject === ALL || exam.subject === subject);
  const rows = expanded ? exams : exams.slice(0, FIRST_ROWS);
  const stats = [
    { label: "Ujian", value: data.total },
    { label: "Rata-rata", value: data.average },
    { label: "Lulus", value: data.passed },
  ];
  return (
    <div className="flex flex-col gap-10">
      <dl className="flex gap-x-9 rounded-[26px] bg-[#F4F1FF] px-6 sm:gap-x-14 py-5">
        {stats.map((item) => (
          <div key={item.label} className="flex flex-col-reverse">
            <dt className="text-base text-[#4A4C66]">{item.label}</dt>
            <dd className="eh-title text-[40px] text-[#4830A9]">{item.value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-10">
          {data.subjects.length > 1 ? (
            <label className="-mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="font-extrabold">Tampilkan</span>
              <select
                value={subject}
                onChange={(event) => {
                  setSubject(event.target.value);
                  setExpanded(false);
                }}
                className="eh-field !w-auto max-w-full max-sm:!w-full"
              >
                <option value={ALL}>Semua mapel</option>
                {data.subjects.map((item) => (
                  <option key={item.subject}>{item.subject}</option>
                ))}
              </select>
            </label>
          ) : null}
          <ScoreChart key={subject} exams={exams.slice(0, CHART_EXAMS).reverse()} passingScore={data.passingScore} />
          <section>
            <h2 className="eh-title mb-2 text-[27px]">Semua ujianmu</h2>
            <ul>
              {rows.map((exam) => (
                <li key={exam.resultId} className="border-t-2 border-[#ECEDF5]">
                  <Link href={resultHref(exam)} className="flex min-h-[72px] items-center gap-4 rounded-xl px-1 py-3 hover:bg-[#F7F7FC]">
                    <span className={cn("eh-title w-[50px] flex-none text-[29px]", exam.passed ? "text-[#167A4B]" : "text-[#96203A]")}>{exam.score}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-black">{exam.subject}</span>
                      <span className="block text-base text-[#4A4C66]">
                        Kelas {exam.grade} {exam.educationLevel}, {dateOf(exam.createdAt, true)}
                      </span>
                      {exam.questionCount ? (
                        <span className="block text-base text-[#4A4C66]">
                          Pilihan ganda: {exam.correct} dari {exam.questionCount}
                        </span>
                      ) : null}
                    </span>
                    <span className="flex-none text-base font-black text-[#4830A9] underline underline-offset-4">Bahas</span>
                  </Link>
                </li>
              ))}
            </ul>
            {rows.length < exams.length ? (
              <button type="button" onClick={() => setExpanded(true)} className="eh-btn eh-btn-white mt-3 max-sm:w-full">
                Lihat {exams.length - rows.length} lagi
              </button>
            ) : null}
          </section>
        </div>
        <ToReview data={data} />
      </div>
      <Link href="/exam/setup" className="eh-btn eh-btn-primary self-start max-sm:w-full">
        Kerjakan ujian baru
      </Link>
    </div>
  );
}

/** Riwayat UjianKu di profil: hanya terlihat oleh pemilik akun. */
export function ExamHistory() {
  const history = useApi<ExamHistoryDTO>("/me/exams");
  return (
    <Loaded state={history} loading="Lagi ambil riwayat ujianmu">
      {(data) =>
        data.total ? (
          <History data={data} />
        ) : (
          <StateMessage
            mood="encourage"
            title="Belum ada ujian"
            action={
              <Link href="/exam/setup" className="eh-btn eh-btn-primary">
                Kerjakan ujian pertama
              </Link>
            }
          >
            Habis ngerjain UjianKu, nilai dan bagian yang perlu diulang muncul di sini.
          </StateMessage>
        )
      }
    </Loaded>
  );
}
