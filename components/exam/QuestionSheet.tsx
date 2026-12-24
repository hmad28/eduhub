"use client";

import { useT } from "@/components/i18n/LocaleProvider";
import { cn } from "@/lib/utils";

export interface SheetQuestion {
  key: string;
  done: boolean;
  flagged: boolean;
}

/** Lembar nomor soal: hijau sudah dijawab, bendera emas ditandai, ungu sedang dibuka. */
export function QuestionSheet({ questions, pgCount, step, onPick }: { questions: SheetQuestion[]; pgCount: number; step: number; onPick: (step: number) => void }) {
  const t = useT();
  const parts = [
    { title: t("Pilihan ganda"), from: 0, items: questions.slice(0, pgCount) },
    { title: t("Esai"), from: pgCount, items: questions.slice(pgCount) },
  ].filter((part) => part.items.length);
  return (
    <div className="flex flex-col gap-5">
      {parts.map((part) => (
        <section key={part.title}>
          <h3 className="mb-2.5 !tracking-normal flex items-baseline justify-between gap-3">
            <span className="eh-title text-[22px]">{part.title}</span>
            <span className="font-[family-name:var(--font-nunito)] text-base font-extrabold text-[#4A4C66]">{t("{done} dari {total}", { done: part.items.filter((item) => item.done).length, total: part.items.length })}</span>
          </h3>
          <div className="grid grid-cols-5 gap-2.5">
            {part.items.map((item, index) => {
              const position = part.from + index;
              const now = position === step;
              const state = [item.done ? t("sudah dijawab") : t("belum dijawab"), item.flagged ? t("ditandai") : ""].filter(Boolean).join(", ");
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onPick(position)}
                  aria-current={now ? "step" : undefined}
                  aria-label={t("Soal {number}, {state}", { number: position + 1, state })}
                  className={cn(
                    "eh-up relative min-h-12 cursor-pointer rounded-[14px] border-[2.5px] text-[17px] font-black tabular-nums",
                    now ? "border-[#24243A] bg-[#6346D9] text-white" : item.done ? "border-[#167A4B] bg-[#D3F5E1] text-[#0F5A37]" : "border-[#C9CBDE] bg-white text-[#24243A]"
                  )}
                >
                  {position + 1}
                  {item.flagged ? <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 h-[18px] w-[18px] rounded-full border-[2.5px] border-[#24243A] bg-[#F8B83E]" /> : null}
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-base text-[#4A4C66]">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-4 w-4 rounded-[5px] border-2 border-[#167A4B] bg-[#D3F5E1]" />
          {t("Terjawab")}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-4 w-4 rounded-full border-2 border-[#24243A] bg-[#F8B83E]" />
          {t("Ditandai")}
        </li>
      </ul>
    </div>
  );
}
