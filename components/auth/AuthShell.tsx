"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/eduhub/Logo";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { LegalNote } from "./LegalNote";
import { useT } from "@/components/i18n/LocaleProvider";
import { PaperPage } from "@/components/kertas/PaperPage";
import { Diorama, Prop } from "@/components/kertas/parts";

/** Kerangka masuk dan daftar. `below` tampil di luar kartu, langsung di atas kertas. */
export function AuthShell({ title, children, footer, below }: { title: string; children: ReactNode; footer: ReactNode; below: ReactNode }) {
  const t = useT();
  return (
    <PaperPage papers={["#FF4F8B", "#A43DF0", "#6C35F0"]} phase={0.9}>
      <div className="flex items-center justify-between gap-4">
        <Link href="/" aria-label={t("EduHub, beranda")} className="k-logo rounded-full bg-white py-[9px] pl-3 pr-4">
          <Logo size={26} />
        </Link>
        <LanguageSwitch className="!bg-white" />
      </div>
      <div className="grid flex-1 items-center gap-x-[50px] lg:grid-cols-[minmax(0,1fr)_500px]">
        <div className="mx-auto w-[300px] max-lg:-mb-[34px] max-lg:-mt-2 lg:w-full lg:max-w-[560px]">
          <Diorama width="100%" ratio="1 / .86">
            <Prop name="pulauH" size={100} x={50} bottom={0} z={-40} />
            <Prop name="pohon1" size={20} x={20} bottom={42} z={-20} delay={100} />
            <Prop name="rumah" size={20} x={82} bottom={44} z={-20} delay={200} />
            <Prop name="r_lompat" size={40} x={50} bottom={38} z={40} delay={320} />
            <Prop name="jamur" size={10} x={86} bottom={36} z={50} delay={420} />
            <Prop name="bunga" size={7} x={14} bottom={38} z={50} delay={460} />
          </Diorama>
        </div>
        <main className="mx-auto grid w-full max-w-[500px] gap-[18px] lg:py-6">
          <div className="k-card flex flex-col gap-4 px-5 py-6 md:px-[42px] md:py-[38px]" data-board="1">
            <h1 className="eh-title text-[38px] !leading-none md:text-[50px]">{title}</h1>
            {children}
            <p className="text-center">{footer}</p>
          </div>
          <div className="text-center text-white [&_.eh-link]:!text-white">
            {below}
            <LegalNote />
          </div>
        </main>
      </div>
    </PaperPage>
  );
}
