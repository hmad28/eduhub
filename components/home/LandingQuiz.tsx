"use client";

import { useState, type ReactNode } from "react";
import { useT } from "@/components/i18n/LocaleProvider";
import { Cut, PaperLink, TITLE } from "@/components/kertas/parts";
import { msg } from "@/lib/i18n/translate";

interface Question {
  subject: string;
  text: string;
  answer: number;
  options: { text: string; why: string }[];
}

const QUESTIONS: Question[] = [
  {
    subject: msg("IPA"),
    text: msg("Mana yang termasuk komponen abiotik?"),
    answer: 1,
    options: [
      { text: msg("Jamur"), why: msg("Jamur itu makhluk hidup, jadi biotik. Cari yang nggak hidup, ya.") },
      { text: msg("Cahaya matahari"), why: msg("Cahaya itu unsur tak hidup, sama seperti air, udara, dan tanah.") },
      { text: msg("Belalang"), why: msg("Belalang itu makhluk hidup, jadi biotik. Cari yang nggak hidup, ya.") },
    ],
  },
  {
    subject: msg("Matematika"),
    text: msg("Harga buku Rp20.000, diskon 25%. Jadi bayar berapa?"),
    answer: 0,
    options: [
      { text: "Rp15.000", why: msg("25% dari 20.000 itu 5.000. Sisanya 15.000.") },
      { text: "Rp5.000", why: msg("Itu besar potongannya. Kurangi dulu dari harga awal.") },
      { text: "Rp17.500", why: msg("Coba hitung lagi 25% dari 20.000. Hasilnya bukan 2.500.") },
    ],
  },
  {
    subject: msg("Bahasa Inggris"),
    text: "She ___ to school every day.",
    answer: 2,
    options: [
      { text: "go", why: msg("Go dipakai untuk I, you, we, dan they. Untuk she beda lagi.") },
      { text: "going", why: msg("Going butuh is di depannya. Di sini kebiasaan sehari-hari.") },
      { text: "goes", why: msg("Untuk she, kata kerjanya ditambah -es: goes.") },
    ],
  },
];
const CARD_COLORS = ["#FFD23F", "#2BE0BE", "#FF9BC0"];

/** Tiga kartu yang dibalik. Salah tetap dapat penjelasan dan boleh membuka kartu lain. */
export function LandingQuiz({ compact, heading }: { compact: boolean; heading: ReactNode }) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [opened, setOpened] = useState<number[]>([]);
  const question = QUESTIONS[index];
  const solved = opened.includes(question.answer);
  const last = index === QUESTIONS.length - 1;
  return (
    <div className="k-in k-center">
      {heading}
      <p className="k-lead">{t("Salah juga nggak apa-apa. Nggak ada nyawa yang habis.")}</p>
      <div className="k-card" style={{ padding: compact ? "16px 20px" : "20px 40px 22px", marginTop: 8 }}>
        <div style={{ fontWeight: 900, fontSize: 16, color: "#5B2BE0" }}>{t("{subject}, soal {number} dari {total}", { subject: t(question.subject), number: index + 1, total: QUESTIONS.length })}</div>
        <h3 style={{ ...TITLE, fontSize: compact ? 27 : 42, marginTop: 6 }}>{t(question.text)}</h3>
      </div>
      <div style={{ ...{ display: "flex", alignSelf: "stretch", gap: compact ? 16 : 30, marginTop: 16 }, ...(compact ? { flexDirection: "column" } : { justifyContent: "center" }) }}>
        {question.options.map((option, position) => {
          const open = opened.includes(position);
          const right = position === question.answer;
          return (
            <div key={`${index}-${position}`} className="k-flip k-rise" style={{ ...{ "--d": `${`${position * 130}ms`}`, height: compact ? 126 : 320 }, ...(compact ? {} : { flex: "1 1 0", maxWidth: 350 }) }}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => {
                  if (!solved && !open) setOpened([...opened, position]);
                }}
              >
                <span className="k-flip-side" style={{ ...TITLE, background: CARD_COLORS[position], fontSize: compact ? 30 : 42 }}>
                  {t(option.text)}
                </span>
                {/* Isinya baru dipasang setelah dibuka, supaya jawabannya tidak bocor ke pembaca layar. */}
                <span className="k-flip-side k-flip-back" style={{ background: !open ? "#E6D6AE" : right ? "#BFF0D2" : "#FFD3DA", color: right ? "#0F4A30" : "#7A1830" }}>
                  {open ? (
                    <>
                      <strong style={{ ...TITLE, fontSize: compact ? 22 : 32 }}>{t(option.text)}</strong>
                      <span style={{ fontWeight: 800, fontSize: compact ? 16 : 20, lineHeight: 1.32 }}>{t(option.why)}</span>
                    </>
                  ) : null}
                </span>
              </button>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: "14px 22px", marginTop: 10, minHeight: compact ? 150 : 270 }}>
        <Cut name={solved ? "r_joget" : opened.length ? "r_jalan" : "r_teropong"} width={compact ? 140 : 250} />
        <div className="k-card" aria-live="polite" style={{ padding: "16px 24px", fontWeight: 900, fontSize: compact ? 19 : 24 }}>
          {solved ? t("Tepat!") : opened.length ? t("Hampir! Buka yang lain.") : t("Menurutmu yang mana?")}
        </div>
        {solved && !last ? (
          <button
            type="button"
            className="k-btn"
            onClick={() => {
              setIndex(index + 1);
              setOpened([]);
            }}
            style={{ minHeight: 64, padding: "0 34px", borderRadius: 999, background: "#4A1FB8", color: "#FFFFFF", fontWeight: 900, fontSize: 20, cursor: "pointer" }}
          >
            {t("Soal berikutnya")}
          </button>
        ) : null}
        {solved && last ? (
          <PaperLink href="/learn" tone="deep">
            {t("Mulai petualangan")}
          </PaperLink>
        ) : null}
      </div>
    </div>
  );
}
