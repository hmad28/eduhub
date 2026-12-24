import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { Logo } from "@/components/eduhub/Logo";
import { Cloud, Fox } from "@/components/eduhub/ui";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { getT } from "@/lib/i18n/server";
import { CONTACT_EMAIL } from "@/lib/site";
import type { LegalDocument } from "./content";

/** Halaman bacaan tenang untuk kebijakan privasi dan syarat pakai. */
export async function LegalPage({ document }: { document: LegalDocument }) {
  const t = await getT();
  return (
    <div className="eh min-h-dvh bg-white">
      <header className="relative overflow-clip bg-[#C4E7FF] px-5 pb-20 pt-5 md:px-6 md:pb-24">
        <Cloud className="right-[4%] top-24 w-32 max-md:hidden" />
        <div className="relative mx-auto flex max-w-[760px] items-center justify-between gap-4">
          <Link href="/" aria-label={t("EduHub, beranda")} className="flex min-h-11 items-center rounded-xl">
            <Logo size={40} />
          </Link>
          <LanguageSwitch />
        </div>
        <div className="relative mx-auto mt-8 flex max-w-[760px] items-end justify-between gap-6">
          <div className="min-w-0 flex-1">
            <h1 className="eh-title text-[clamp(38px,6vw,58px)] !leading-[1.04]">{t(document.title)}</h1>
            <p className="mt-3 max-w-[30em] text-[19px] text-[#3A3B57]">{t(document.lead)}</p>
            <p className="mt-3 text-base font-extrabold text-[#3A3B57]">{t("Berlaku sejak 24 Desember 2026")}</p>
          </div>
          <div className="w-[150px] flex-none max-sm:hidden">
            <Fox mood={document.mood} />
          </div>
        </div>
        <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-[44px] w-full">
          <path d="M0 90H1440V50C1280 0 1120 6 960 46S640 90 480 48 160 2 0 50Z" fill="#fff" />
        </svg>
      </header>
      <main className="mx-auto flex max-w-[760px] flex-col md:max-w-[808px] gap-10 px-5 pb-20 pt-8 md:px-6">
        {document.sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-judul`} className="scroll-mt-6">
            <h2 id={`${section.id}-judul`} className="eh-title text-[28px]">
              {t(section.title)}
            </h2>
            {section.text?.map((text) => (
              <p key={text} className="mt-2.5 text-[#3A3B57]">
                {t(text)}
              </p>
            ))}
            {section.points ? (
              <ul className="mt-2.5 flex list-disc flex-col gap-2 pl-6 text-[#3A3B57] marker:text-[#6346D9]">
                {section.points.map((text) => (
                  <li key={text}>{t(text)}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        <section className="rounded-[24px] bg-[#F4F1FF] px-6 py-6" aria-labelledby="kontak-judul">
          <h2 id="kontak-judul" className="eh-title text-[28px]">
            {t("Ada pertanyaan?")}
          </h2>
          <p className="mt-2 text-[#3A3B57]">{t("EduHub dikelola Hammad Studio. Kirim email kalau ada yang mau ditanyakan soal datamu atau halaman ini.")}</p>
          <a href={`mailto:${CONTACT_EMAIL}`} className="eh-link mt-2 inline-flex min-h-11 items-center gap-2 break-all">
            <Mail size={20} aria-hidden="true" className="flex-none" />
            {CONTACT_EMAIL}
          </a>
        </section>
        <nav aria-label={t("Halaman lain")} className="flex flex-wrap items-center gap-x-8 gap-y-2">
          <Link href="/" className="eh-link inline-flex min-h-11 items-center gap-2">
            <ArrowLeft size={20} strokeWidth={3} aria-hidden="true" />
            {t("Ke beranda")}
          </Link>
          <Link href={document.other.href} className="eh-link inline-flex min-h-11 items-center">
            {t(document.other.label)}
          </Link>
        </nav>
      </main>
    </div>
  );
}
