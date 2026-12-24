"use client";

import type { ReactNode } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { useT } from "@/components/i18n/LocaleProvider";
import { cn } from "@/lib/utils";
import type { ExamResult } from "@/types/result";

const OPTIONS = ["A", "B", "C", "D", "E"] as const;

/** Satu baris pembahasan yang bisa dibuka. Dikendalikan dari luar supaya "Buka semua" dan cetak ikut jalan. */
function Row({ open, onToggle, number, question, badge, badgeClass, children }: { open: boolean; onToggle: (open: boolean) => void; number: number; question: string; badge: ReactNode; badgeClass: string; children: ReactNode }) {
  return (
    <details open={open} onToggle={(event) => onToggle(event.currentTarget.open)} className="group border-b-2 border-[#ECEDF5] last:border-0 print:break-inside-avoid">
      <summary className="flex cursor-pointer list-none items-start gap-3.5 rounded-2xl py-4 [&::-webkit-details-marker]:hidden">
        <span className={cn("grid h-11 min-w-11 flex-none place-items-center rounded-full border-[2.5px] px-2 text-[17px] font-black tabular-nums", badgeClass)}>{badge}</span>
        <span className="min-w-0 flex-1 group-[:not([open])]:line-clamp-2 group-open:pt-1.5 group-[:not([open])]:mt-1.5">
          <span className="font-black text-[#4830A9]">{number}.</span>{" "}
          <span className="break-words font-extrabold">{question}</span>
        </span>
        <ChevronDown aria-hidden="true" className="mt-2 h-6 w-6 flex-none text-[#5A5D75] transition-transform group-open:rotate-180 print:hidden" strokeWidth={3} />
      </summary>
      <div className="flex flex-col gap-4 pb-6 sm:pl-[58px]">{children}</div>
    </details>
  );
}

function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="font-[family-name:inherit] text-[17px] !font-black">{title}</h4>
      <div className="text-[#3A3B57]">{children}</div>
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
      badgeClass={correct ? "border-[#167A4B] bg-[#D3F5E1] text-[#0F5A37]" : "border-[#B52E47] bg-[#FFE8EC] text-[#96203A]"}
      badge={
        <>
          {correct ? <Check aria-hidden="true" className="h-6 w-6" strokeWidth={3.4} /> : <X aria-hidden="true" className="h-6 w-6" strokeWidth={3.4} />}
          <span className="sr-only">{correct ? t("Benar") : mine ? t("Salah") : t("Kosong")}</span>
        </>
      }
    >
      <ul className="flex flex-col gap-2">
        {OPTIONS.filter((option) => soal.opsi[option]).map((option) => {
          const right = option === soal.jawabanBenar;
          const chosen = option === mine;
          return (
            <li key={option} className={cn("flex items-start gap-3 rounded-2xl px-4 py-2.5", right ? "bg-[#E5F8EB] text-[#0F5A37]" : chosen ? "bg-[#FFE8EC] text-[#96203A]" : "text-[#3A3B57]")}>
              <span className="font-black">{option}.</span>
              <span className="min-w-0 flex-1 break-words">{soal.opsi[option]}</span>
              {right || chosen ? <span className="flex-none text-base font-black">{right && chosen ? t("Jawabanmu, tepat") : right ? t("Yang tepat") : t("Jawabanmu")}</span> : null}
            </li>
          );
        })}
      </ul>
      {mine ? null : <p className="font-extrabold text-[#96203A]">{t("Soal ini kosong.")}</p>}
      {review?.pembahasan ? <Note title={t("Kenapa begitu?")}>{review.pembahasan}</Note> : null}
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
      badgeClass={score >= 80 ? "border-[#167A4B] bg-[#D3F5E1] text-[#0F5A37]" : score >= 60 ? "border-[#8B530C] bg-[#FFF1D8] text-[#6E3F05]" : "border-[#B52E47] bg-[#FFE8EC] text-[#96203A]"}
    >
      <Note title={t("Jawabanmu")}>
        <p className="whitespace-pre-line break-words">{mine || t("Soal ini kosong.")}</p>
      </Note>
      {mine && grade?.feedback ? <Note title={t("Kata AI")}>{grade.feedback}</Note> : null}
      {mine && grade?.konsepBenar?.length ? (
        <div className="rounded-2xl bg-[#E5F8EB] px-5 py-4 text-[#0F5A37]">
          <h4 className="font-[family-name:inherit] text-[17px] !font-black">{t("Yang sudah tepat")}</h4>
          <ul className="list-disc pl-5">
            {grade.konsepBenar.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {mine && grade?.konsepKurang?.length ? (
        <div className="rounded-2xl bg-[#FFF1D8] px-5 py-4 text-[#6E3F05]">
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
