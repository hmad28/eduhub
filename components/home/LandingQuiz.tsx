"use client";

import { useState } from "react";
import Link from "next/link";
import { Fox } from "@/components/eduhub/ui";

const QUESTIONS = [
  {
    subject: "IPA",
    text: "Mana yang termasuk komponen abiotik?",
    answer: 1,
    options: [
      { label: "Jamur", why: "Jamur itu makhluk hidup, jadi biotik. Cari yang nggak hidup, ya." },
      { label: "Cahaya matahari", why: "Cahaya itu unsur tak hidup, sama seperti air, udara, dan tanah." },
      { label: "Belalang", why: "Belalang itu makhluk hidup, jadi biotik. Cari yang nggak hidup, ya." },
    ],
  },
  {
    subject: "Matematika",
    text: "Harga buku Rp20.000, diskon 25%. Jadi bayar berapa?",
    answer: 0,
    options: [
      { label: "Rp15.000", why: "25% dari 20.000 itu 5.000. Sisanya 15.000." },
      { label: "Rp5.000", why: "Itu besar potongannya. Kurangi dulu dari harga awal." },
      { label: "Rp17.500", why: "Coba hitung lagi 25% dari 20.000. Hasilnya bukan 2.500." },
    ],
  },
  {
    subject: "Bahasa Inggris",
    text: "She ___ to school every day.",
    answer: 2,
    options: [
      { label: "go", why: "Go dipakai untuk I, you, we, dan they. Untuk she beda lagi." },
      { label: "going", why: "Going butuh is di depannya. Di sini kebiasaan sehari-hari." },
      { label: "goes", why: "Untuk she, kata kerjanya ditambah -es: goes." },
    ],
  },
];

export function LandingQuiz() {
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const question = QUESTIONS[index];
  const right = pick === question.answer;
  const last = index === QUESTIONS.length - 1;
  const panel = right ? ["#D6F5E1", "#0F5A37"] : pick !== null ? ["#FFF1D8", "#6E3F05"] : ["#F4F4FA", "#4A4C66"];

  return (
    <div className="relative w-full max-w-[560px] pt-[92px]">
      <div className="absolute right-10 top-0 w-[112px]">
        <Fox mood={right ? "celebrate" : pick !== null ? "encourage" : "thinking"} />
      </div>
      <div className="relative overflow-hidden rounded-[28px] border-[2.5px] border-[#24243A] bg-white shadow-[0_8px_0_#24243A]">
        <div className="px-5 pb-6 pt-5 sm:px-7">
          <div className="flex justify-between text-base font-extrabold text-[#4A4C66]">
            <span>{question.subject}</span>
            <span>
              Soal {index + 1} dari {QUESTIONS.length}
            </span>
          </div>
          <h3 className="eh-title mb-4 mt-2 text-[25px]">{question.text}</h3>
          <div key={index} role="group" aria-label="Pilihan jawaban" className="eh-enter flex flex-col gap-3">
            {question.options.map((option, position) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={pick === position}
                data-look={pick === position ? (right ? "yes" : "no") : undefined}
                disabled={right}
                onClick={() => setPick(position)}
                className="eh-option"
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div aria-live="polite" className="min-h-[176px] px-5 py-5 transition-colors sm:px-7" style={{ background: panel[0], color: panel[1] }}>
          <div className="eh-title text-[23px]">{right ? "Tepat!" : pick !== null ? "Hampir! Coba lagi." : "Menurutmu yang mana?"}</div>
          <p>{pick !== null ? question.options[pick].why : "Klik satu jawaban. Penjelasannya langsung muncul di sini."}</p>
          {right ? (
            last ? (
              <Link href="/learn" className="eh-btn eh-btn-primary mt-3">
                Mulai petualangan
              </Link>
            ) : (
              <button
                type="button"
                className="eh-btn eh-btn-success mt-3"
                onClick={() => {
                  setIndex(index + 1);
                  setPick(null);
                }}
              >
                Soal berikutnya
              </button>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}
