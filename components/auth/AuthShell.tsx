import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/eduhub/Logo";
import { Art, Cloud, FoxShow } from "@/components/eduhub/ui";
import { Reveal } from "@/components/eduhub/Reveal";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { LegalNote } from "./LegalNote";
import { useT } from "@/components/i18n/LocaleProvider";

export function AuthShell({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  const t = useT();
  return (
    <div className="eh flex min-h-dvh bg-white">
      <div className="relative hidden flex-[1.2] flex-col justify-center overflow-clip bg-[#C4E7FF] p-8 lg:flex">
        <Cloud className="left-[6%] top-16 w-36" />
        <Cloud className="right-[6%] top-32 w-40" delay={6} />
        <Cloud className="bottom-16 left-[10%] w-44" delay={9} />
        <div className="eh-bob relative mx-auto w-full max-w-[560px]">
          <Art src="landing/hero" priority />
          <div className="absolute left-[12.5%] top-[43%] w-[17.5%]">
            <Reveal now from="drop" delay={1}>
              <FoxShow moods={["idle", "look", "jump", "read", "dance"]} />
            </Reveal>
          </div>
        </div>
      </div>
      <main className="flex min-w-0 flex-1 flex-col items-center justify-center px-6 py-8">
        <div className="flex w-full max-w-[420px] flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" aria-label={t("EduHub, beranda")} className="flex min-h-11 items-center rounded-xl">
              <Logo size={40} />
            </Link>
            <LanguageSwitch />
          </div>
          <h1 className="eh-title text-[40px]">{title}</h1>
          {children}
          <p className="text-center">{footer}</p>
          <LegalNote />
        </div>
      </main>
    </div>
  );
}
