"use client";

import type { ReactNode } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { useT } from "@/components/i18n/LocaleProvider";
import { cn } from "@/lib/utils";
import type { ExamResult } from "@/types/result";

const OPTIONS = ["A", "B", "C", "D", "E"] as const;

/** Satu baris pembahasan yang bisa dibuka. Dikendalikan dari luar supaya "Buka semua" dan cetak ikut jalan. */
type Tone = readonly [background: string, ink: string, edge: string];
const GOOD: Tone = ["#BFF0D2", "#0F5A37", "#2FC98B"];
const HALF: Tone = ["#FFF0C2", "#6E3F05", "#FFB020"];
const BAD: Tone = ["#FFD3DA", "#96203A", "#FF4F6D"];

function Row({ open, onToggle, number, question, badge, tone, children }: { open: boolean; onToggle: (open: boolean) => void; number: number; question: string; badge: ReactNode; /** Warna latar dan tulisan lencananya. */ tone: Tone; children: ReactNode }) {
  return (
    <details
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
      data-board="1"
      className="k-card group overflow-clip border-l-[14px] print:break-inside-avoid print:shadow-none"
      style={{ borderLeftColor: tone[2] }}
    >
      <summary className="flex cursor-pointer list-none items-start gap-3.5 px-4 py-4 md:px-7 md:py-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 group-[:not([open])]:line-clamp-2">
          <span className="eh-title break-words text-[21px] !leading-[1.25] md:text-[25px]">
            {number}. {question}
          </span>
        </span>
        <span className="grid h-9 min-w-9 flex-none place-items-center rounded-xl px-2 text-[17px] font-black tabular-nums" style={{ background: tone[0], color: tone[1] }}>
          {badge}
        </span>
        <ChevronDown aria-hidden="true" className="mt-1.5 h-6 w-6 flex-none transition-transform group-open:rotate-180 print:hidden" strokeWidth={3.4} />
      </summary>
      <div className="flex flex-col gap-3.5 px-4 pb-6 md:px-7">{children}</div>
    </details>
  );
}

function Note({ title, warm, children }: { title: string; /** Penjelasan utama, latarnya kuning. */ warm?: boolean; children: ReactNode }) {
  return (
    <div className={warm ? "rounded-2xl bg-[#FFF0C2] px-5 py-3.5" : "px-1"}>
      <h4 className="font-[family-name:inherit] text-[17px] !font-black">{title}</h4>
      <div>{children}</div>
    </div>
  );
}

type RowState = { open: boolean; onToggle: (open: boolean) => void };

export function ReviewPG({ result, index, ...row }: { result: ExamResult; index: number } & RowState) {
  const t = useT();
  const soal = result.examData.pilihanGanda[index];
  const correct = result.penilaian.pilihanGanda[index]?.benar ?? false;
  const review = result.pembahasan.pilihanGanda[index];
  const mine = result.jawabanUser.pilihanGanda[soal.nomor] || null;
  return (
    <Row
      {...row}
      number={soal.nomor}
      question={soal.pertanyaan}
      tone={correct ? GOOD : BAD}
      badge={
        <>
          {correct ? <Check aria-hidden="true" className="h-6 w-6" strokeWidth={3.4} /> : <X aria-hidden="true" className="h-6 w-6" strokeWidth={3.8} />}
          <span className="sr-only">{correct ? t("Benar") : mine ? t("Salah") : t("Kosong")}</span>
        </>
      }
    >
      <ul className="flex flex-col gap-2">
        {OPTIONS.filter((option) => soal.opsi[option]).map((option) => {
          const right = option === soal.jawabanBenar;
          const chosen = option === mine;
          return (
            <li key={option} className={cn("flex items-center gap-3.5 rounded-2xl px-3 py-2", (right || chosen) && "font-black", right ? "bg-[#BFF0D2]" : chosen && "bg-[#FFD3DA]")}>
              <span className={cn("grid h-9 w-9 flex-none place-items-center rounded-xl font-black", right || chosen ? "bg-white" : "bg-[#F0E9FF]")}>{option}</span>
              <span className="min-w-0 flex-1 break-words">{soal.opsi[option]}</span>
              {right || chosen ? <span className="flex-none text-base font-black">{right && chosen ? t("Jawabanmu, tepat") : right ? t("Yang tepat") : t("Jawabanmu")}</span> : null}
            </li>
          );
        })}
      </ul>
      {mine ? null : <p className="font-extrabold text-[#96203A]">{t("Soal ini kosong.")}</p>}
      {review?.pembahasan ? <Note warm title={t("Kenapa begitu?")}>{review.pembahasan}</Note> : null}
      {review?.konsepTerkait ? <Note title={t("Materi terkait")}>{review.konsepTerkait}</Note> : null}
      {review?.tips ? <Note title={t("Biar ingat")}>{review.tips}</Note> : null}
    </Row>
  );
}

export function ReviewEssay({ result, index, ...row }: { result: ExamResult; index: number } & RowState) {
  const t = useT();
  const soal = result.examData.essay[index];
  const grade = result.penilaian.essay[index];
  const review = result.pembahasan.essay[index];
  const score = Math.round(grade?.nilai ?? 0);
  const mine = result.jawabanUser.essay[soal.nomor]?.trim();
  const ideal = review?.contohJawabanIdeal || soal.kunciJawaban;
  return (
    <Row
      {...row}
      number={result.examData.pilihanGanda.length + index + 1}
      question={soal.pertanyaan}
      badge={
        <>
          <span className="sr-only">{t("Nilai")} </span>
          {score}
        </>
      }
      tone={score >= 80 ? GOOD : score >= 60 ? HALF : BAD}
    >
      <Note title={t("Jawabanmu")}>
        <p className="whitespace-pre-line break-words">{mine || t("Soal ini kosong.")}</p>
      </Note>
      {mine && grade?.feedback ? <Note title={t("Kata AI")}>{grade.feedback}</Note> : null}
      {mine && grade?.konsepBenar?.length ? (
        <div className="rounded-2xl bg-[#DFF8E8] px-5 py-4 text-[#0F5A37]">
          <h4 className="font-[family-name:inherit] text-[17px] !font-black">{t("Yang sudah tepat")}</h4>
          <ul className="list-disc pl-5">
            {grade.konsepBenar.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {mine && grade?.konsepKurang?.length ? (
        <div className="rounded-2xl bg-[#FFF0C2] px-5 py-4 text-[#6E3F05]">
          <h4 className="font-[family-name:inherit] text-[17px] !font-black">{t("Yang perlu ditambah")}</h4>
          <ul className="list-disc pl-5">
            {grade.konsepKurang.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {ideal ? <Note title={t("Contoh jawaban yang bagus")}>{ideal}</Note> : null}
      {review?.pembahasan ? <Note title={t("Pembahasan")}>{review.pembahasan}</Note> : null}
      {review?.konsepTerkait ? <Note title={t("Materi terkait")}>{review.konsepTerkait}</Note> : null}
    </Row>
  );
}
