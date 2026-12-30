"use client";

import { useState } from "react";
import { Board } from "@/components/kertas/kit";
import { cn } from "@/lib/utils";
import { msg } from "@/lib/i18n/translate";
import { useT } from "@/components/i18n/LocaleProvider";

const CARDS: { claim: string; answer: boolean; why: string }[] = [
  { claim: msg("Cahaya matahari butuh sekitar 8 menit buat sampai ke Bumi."), answer: true, why: msg("Jaraknya sekitar 150 juta kilometer. Jadi matahari yang kamu lihat adalah matahari 8 menit yang lalu.") },
  { claim: msg("Tulang orang dewasa lebih banyak daripada tulang bayi."), answer: false, why: msg("Bayi punya sekitar 270 sampai 300 tulang. Sebagian menyatu saat tumbuh, jadi orang dewasa punya 206.") },
  { claim: msg("Gurita punya tiga jantung."), answer: true, why: msg("Dua memompa darah ke insang, satu lagi ke seluruh tubuh.") },
  { claim: msg("Angka 1 termasuk bilangan prima."), answer: false, why: msg("Bilangan prima punya tepat dua faktor. Angka 1 cuma punya satu, yaitu dirinya sendiri.") },
  { claim: msg("Kilat terlihat lebih dulu daripada guntur karena cahaya lebih cepat dari suara."), answer: true, why: msg("Keduanya terjadi hampir bersamaan, tapi suaranya sampai belakangan.") },
  { claim: msg("Air selalu mendidih di 100 derajat Celsius, termasuk di puncak gunung."), answer: false, why: msg("Di tempat tinggi tekanan udaranya lebih rendah, jadi air mendidih di suhu yang lebih rendah.") },
  { claim: msg("Lumba-lumba adalah ikan."), answer: false, why: msg("Lumba-lumba mamalia. Bernapas dengan paru-paru dan menyusui anaknya.") },
  { claim: msg("Indonesia dilewati garis khatulistiwa."), answer: true, why: msg("Salah satu kota yang dilewatinya adalah Pontianak, di Kalimantan Barat.") },
];

/** Tebak cepat selama menunggu. Tidak dinilai, tidak memberi XP, dan tidak disimpan. */
export function WaitingQuiz() {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [guess, setGuess] = useState<boolean | null>(null);
  const card = CARDS[index % CARDS.length];
  const right = guess === card.answer;
  return (
    <Board aria-label={t("Tebak cepat")} className="flex min-h-[230px] w-full max-w-[760px] flex-col text-left md:mt-4">
      <p className="font-black text-[#5B2BE0]">{t("Sambil nunggu, bener atau salah?")}</p>
      <p key={index} className="eh-title eh-pop mt-1.5 text-[23px] !leading-[1.2]">
        {t(card.claim)}
      </p>
      <div aria-live="polite" className="flex-1">
        {guess === null ? null : (
          <p className={cn("eh-pop mt-3 rounded-2xl px-4 py-3 leading-snug", right ? "bg-[#E5F8EB] text-[#0F5A37]" : "bg-[#FFF0C2] text-[#6E3F05]")}>
            <b className="font-black">{right ? t("Betul!") : card.answer ? t("Ternyata bener.") : t("Ternyata salah.")}</b> {t(card.why)}
          </p>
        )}
      </div>
      <div className="mt-4 flex gap-3">
        {guess === null ? (
          <>
            <button type="button" onClick={() => setGuess(true)} className="eh-btn eh-btn-gold flex-1">
              {t("Bener")}
            </button>
            <button type="button" onClick={() => setGuess(false)} className="eh-btn eh-btn-gold flex-1">
              {t("Salah")}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              setIndex(index + 1);
              setGuess(null);
            }}
            className="eh-btn eh-btn-gold flex-1"
          >
            {t("Satu lagi")}
          </button>
        )}
      </div>
    </Board>
  );
}
