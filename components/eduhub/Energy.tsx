"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useT } from "@/components/i18n/LocaleProvider";
import type { Translate } from "@/lib/i18n/translate";
import type { EnergyDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import { SaveLink } from "./guest";
import { Sheet } from "./Sheet";
import { Fox, Sk } from "./ui";
import { useViewer } from "./Viewer";
import { Cut } from "@/components/kertas/parts";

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
          <span key={index} className="grid min-w-0 flex-1 place-items-center">
            <Cut name="petir" width="min(44px, 90%)" style={on ? undefined : { filter: "grayscale(1) opacity(.35)" }} />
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
    <p className={cn("flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-[20px] bg-[#FFD23F] px-4 py-3 text-left font-extrabold", className)}>
      <span>{t("Paket langganan")}</span>
      <span className="rounded-full bg-[#24143F] px-3 py-1 text-white">{t("Segera hadir")}</span>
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
      <ul className="mt-4 flex flex-col gap-2">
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
        className={cn("k-stat !min-h-11 flex-none cursor-pointer !text-base md:!min-h-12 md:!text-lg", className)}
      >
        <Cut name="petir" width={22} style={empty ? { filter: "grayscale(1) opacity(.45)" } : undefined} />
        {data.left}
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
    <section role="status" data-board="1" className="k-card flex flex-col items-center gap-4 px-5 py-7 text-center sm:px-8">
      <div className="w-[160px]">
        <Fox mood="resting" />
      </div>
      <div>
        <h2 className="eh-title text-[36px]">{t("Energimu habis")}</h2>
        <p className="font-extrabold">{refillText(t, energy.minutesToFull)}</p>
      </div>
      <EnergyBar energy={energy} className="max-w-[340px]" />
      <p className="max-w-[28em]">{t("Sambil nunggu, petualangan yang sudah jadi dan latihan ujian tetap bisa kamu kerjakan.")}</p>
      <PlanSoon className="max-w-[340px] justify-center text-center" />
    </section>
  );
}
