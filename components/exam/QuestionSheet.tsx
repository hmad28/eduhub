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
            <span className="eh-title text-[26px]">{part.title}</span>
            <span className="font-[family-name:var(--font-nunito)] text-base font-black">{t("{done} dari {total}", { done: part.items.filter((item) => item.done).length, total: part.items.length })}</span>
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
                    "eh-up relative min-h-[50px] cursor-pointer rounded-[15px] text-lg font-black tabular-nums shadow-[0_4px_0_rgb(36_20_63/.18)]",
                    now ? "bg-[#5B2BE0] text-white" : item.done ? "bg-[#8FE3B4]" : "bg-[#EFE8FF]"
                  )}
                >
                  {position + 1}
                  {item.flagged ? <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full border-[3px] border-white bg-[#FF4F6D]" /> : null}
                </button>
              );
            })}
          </div>
        </section>
      ))}
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[15px] font-black">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-[18px] w-[18px] rounded-md bg-[#8FE3B4]" />
          {t("Terjawab")}
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="h-[18px] w-[18px] rounded-full bg-[#FF4F6D]" />
          {t("Ditandai")}
        </li>
      </ul>
    </div>
  );
}
