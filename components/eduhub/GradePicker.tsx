"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { LearnerProfileDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage } from "./api";
import { Logo } from "./Logo";
import { Art, Cloud, Fox, FormError } from "./ui";

const LEVELS = [
  { id: "SD", range: "Kelas 1 sampai 6", grades: [1, 2, 3, 4, 5, 6] },
  { id: "SMP", range: "Kelas 7 sampai 9", grades: [7, 8, 9] },
  { id: "SMA", range: "Kelas 10 sampai 12", grades: [10, 11, 12] },
] as const;

export function GradePicker({
  initialLevel,
  initialGrade,
}: {
  initialLevel: LearnerProfileDTO["educationLevel"];
  initialGrade: number | null;
}) {
  const router = useRouter();
  const [level, setLevel] = useState<(typeof LEVELS)[number]["id"]>(initialLevel ?? "SD");
  const [grade, setGrade] = useState<number | null>(initialGrade);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const grades = LEVELS.find((item) => item.id === level)?.grades ?? [];

  async function save() {
    setSaving(true);
    setError("");
    try {
      await api("/me/profile", { method: "PATCH", body: { educationLevel: level, grade } });
      router.replace("/learn");
      router.refresh();
    } catch (failure) {
      setError(failureMessage(failure));
      setSaving(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col">
      <div className="relative flex flex-1 flex-col items-center gap-7 overflow-clip bg-[#C4E7FF] px-5 pb-12 pt-6">
        <Cloud className="left-[5%] top-28 w-40" />
        <Cloud className="right-[4%] top-20 w-44" delay={6} />
        <Logo size={36} />
        <div className="relative flex items-center gap-4">
          <div className="w-[clamp(66px,9vw,96px)] flex-none">
            <Fox />
          </div>
          <div className="rounded-3xl border-[2.5px] border-[#24243A] bg-white px-6 py-4">
            <h1 className="eh-title text-[clamp(27px,4vw,42px)]">Kamu kelas berapa?</h1>
            <p className="text-[#4A4C66]">Biar materinya pas. Bisa diganti kapan aja.</p>
          </div>
        </div>
        <div role="group" aria-label="Jenjang" className="relative grid w-full max-w-[720px] grid-cols-3 gap-2.5 md:gap-5">
          {LEVELS.map((item) => {
            const on = item.id === level;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setLevel(item.id);
                  if (!on) setGrade(null);
                }}
                className={cn(
                  "eh-lift cursor-pointer rounded-[26px] border-[3px] px-2 pb-4 pt-3 transition-colors",
                  on ? "border-[#24243A] bg-white" : "border-transparent bg-white/35"
                )}
              >
                <span className="eh-isle block">
                  <Art src={`islands/${item.id.toLowerCase()}`} priority />
                </span>
                <span className="eh-title block text-[clamp(24px,3vw,32px)]">{item.id}</span>
                <span className="block text-base text-[#34355A] max-sm:text-sm">{item.range}</span>
              </button>
            );
          })}
        </div>
        <div role="group" aria-label="Kelas" className="relative flex max-w-[330px] flex-wrap justify-center gap-x-5 gap-y-7 pb-2 sm:max-w-none">
          {grades.map((item) => (
            <button
              key={item}
              type="button"
              aria-label={`Kelas ${item}`}
              aria-pressed={item === grade}
              onClick={() => setGrade(item)}
              className={cn("eh-disc eh-title !h-[66px] !w-[80px] text-[30px]", item === grade && "eh-disc-now")}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      <footer className="sticky bottom-0 z-10 flex flex-col items-center gap-2 border-t-[2.5px] border-[#DADBEA] bg-white px-5 pb-6 pt-4">
        <FormError>{error}</FormError>
        <button
          type="button"
          disabled={grade === null || saving}
          onClick={save}
          className="eh-btn eh-btn-primary eh-btn-lg w-full max-w-[440px]"
        >
          {saving ? "Menyimpan" : grade === null ? "Pilih kelasmu dulu" : `Lanjut ke kelas ${grade}`}
        </button>
      </footer>
    </main>
  );
}
