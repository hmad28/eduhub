"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Zap } from "lucide-react";
import { useT } from "@/components/i18n/LocaleProvider";
import type { Translate } from "@/lib/i18n/translate";
import type { EnergyDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import { SaveLink } from "./guest";
import { Sheet } from "./Sheet";
import { Fox, Sk } from "./ui";
import { useViewer } from "./Viewer";

export function useEnergy() {
  const pathname = usePathname();
  const viewer = useViewer();
  const state = useApi<EnergyDTO>(viewer === "none" ? null : "/me/energy");
  const { reload } = state;
  useEffect(() => reload(), [pathname, reload]);
  return state;
}

export function refillText(t: Translate, minutes: number): string {
  const hours = Math.floor(minutes / 60);
  return hours ? t("Penuh lagi dalam {hours} jam {minutes} menit", { hours, minutes: minutes % 60 }) : t("Penuh lagi dalam {minutes} menit", { minutes });
}

/** Satu kotak untuk satu energi. */
export function EnergyBar({ energy, className }: { energy: EnergyDTO; className?: string }) {
  const t = useT();
  return (
    <div role="img" aria-label={t("Energi {left} dari {max}", { left: energy.left, max: energy.max })} className={cn("flex w-full items-center gap-1.5", className)}>
      {Array.from({ length: Math.min(energy.max, 10) }, (_, index) => {
        const on = index < Math.ceil((energy.left / energy.max) * Math.min(energy.max, 10));
        return (
          <span key={index} className={cn("grid h-12 min-w-0 flex-1 place-items-center rounded-xl border-[2.5px] border-[#24243A]", on ? "bg-[#F8B83E] text-[#24243A]" : "bg-[#ECEDF5] text-[#A9ABC4]")}>
            <Zap aria-hidden="true" className="h-5 w-5" strokeWidth={2.6} fill={on ? "currentColor" : "none"} />
          </span>
        );
      })}
    </div>
  );
}

/** Langganan belum dijual, jadi ini keterangan saja, bukan tombol. */
function PlanSoon({ className }: { className?: string }) {
  const t = useT();
  return (
    <p className={cn("flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-2xl bg-[#F4F5FB] px-4 py-3 text-left font-extrabold", className)}>
      <span>{t("Paket langganan")}</span>
      <span className="rounded-full bg-[#E5F8EB] px-3 py-1 text-[#0F5A37]">{t("Segera hadir")}</span>
    </p>
  );
}

function EnergyDetails({ energy }: { energy: EnergyDTO }) {
  const t = useT();
  const guest = useViewer() === "guest";
  return (
    <>
      <EnergyBar energy={energy} />
      <p className="mt-3 text-center font-extrabold">{energy.left < energy.max ? refillText(t, energy.minutesToFull) : t("Lagi penuh")}</p>
      <ul className="mt-4 flex flex-col gap-2 text-[#4A4C66]">
        <li>{t("Bikin petualangan atau ujian dari materimu memakai 1 energi, karena disusun AI.")}</li>
        <li>{t("Belajar, latihan, dan mengulang nggak memakai energi. Kalau AI-nya gagal, energimu balik.")}</li>
      </ul>
      <PlanSoon className="mt-4" />
      {guest ? (
        <SaveLink className="eh-btn eh-btn-primary mt-5 w-full">{t("Masuk, dapat energi lebih banyak")}</SaveLink>
      ) : null}
    </>
  );
}

export function EnergyPill({ className }: { className?: string }) {
  const t = useT();
  const { data } = useEnergy();
  const [open, setOpen] = useState(false);
  if (!data) return <Sk className={cn("h-11 w-14 !rounded-full", className)} />;
  const empty = data.left === 0;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("Energi {left} dari {max}, lihat penjelasannya", { left: data.left, max: data.max })}
        className={cn("eh-up flex min-h-11 flex-none cursor-pointer items-center gap-1 rounded-full text-base font-black", className)}
      >
        <span className={cn("flex h-9 items-center gap-1 rounded-full px-2.5 md:h-11 md:px-3.5", empty ? "bg-[#ECEDF5] text-[#4A4C66]" : "bg-[#E5F8EB] text-[#0F5A37]")}>
          <Zap aria-hidden="true" className="h-5 w-5" strokeWidth={2.6} fill={empty ? "none" : "currentColor"} />
          {data.left}
        </span>
      </button>
      {open ? (
        <Sheet title={empty ? t("Energimu habis") : t("Energi")} mood={empty ? "resting" : undefined} onClose={() => setOpen(false)}>
          <EnergyDetails energy={data} />
        </Sheet>
      ) : null}
    </>
  );
}

/** Pengganti tombol bikin saat energinya habis: kapan penuh lagi, dan apa yang tetap bisa dikerjakan. */
export function OutOfEnergy({ energy }: { energy: EnergyDTO }) {
  const t = useT();
  return (
    <section role="status" className="flex flex-col items-center gap-4 rounded-[28px] border-[2.5px] border-[#24243A] bg-white px-5 py-6 text-center sm:px-8">
      <div className="w-[104px]">
        <Fox mood="resting" />
      </div>
      <div>
        <h2 className="eh-title text-[27px]">{t("Energimu habis")}</h2>
        <p className="font-extrabold">{refillText(t, energy.minutesToFull)}</p>
      </div>
      <EnergyBar energy={energy} className="max-w-[340px]" />
      <p className="max-w-[28em] text-[#4A4C66]">{t("Sambil nunggu, petualangan yang sudah jadi dan latihan ujian tetap bisa kamu kerjakan.")}</p>
      <PlanSoon className="max-w-[340px] justify-center text-center" />
    </section>
  );
}
