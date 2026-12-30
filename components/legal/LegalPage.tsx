import Link from "next/link";
import { Logo } from "@/components/eduhub/Logo";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { Board } from "@/components/kertas/kit";
import { PaperPage } from "@/components/kertas/PaperPage";
import { Cut } from "@/components/kertas/parts";
import { getT } from "@/lib/i18n/server";
import { CONTACT_EMAIL } from "@/lib/site";
import type { LegalDocument } from "./content";

const TONES = ["#FFFFFF", "#FFF0C2", "#DDF3FF", "#FFE0EA", "#DFF8E8", "#E8DFFF"];

/** Halaman bacaan tenang untuk kebijakan privasi dan syarat pakai. */
export async function LegalPage({ document }: { document: LegalDocument }) {
  const t = await getT();
  const contact = t("Ada pertanyaan?");
  return (
    <PaperPage papers={document.papers} phase={document.phase} className="!max-w-[1200px] gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" aria-label={t("EduHub, beranda")} className="k-logo min-h-11 items-center rounded-full bg-white pl-3 pr-4">
          <Logo size={26} />
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <LanguageSwitch />
          <Link href={document.other.href} className="k-stat !px-5">
            {t(document.other.label)}
          </Link>
        </div>
      </header>
      <div className="flex items-end justify-between gap-6">
        <div className="min-w-0 flex-1">
          <h1 className="eh-title text-[clamp(44px,6.4vw,84px)] !leading-none">{t(document.title)}</h1>
          <p className="mt-3 max-w-[32em] text-[clamp(18px,1.6vw,22px)] font-extrabold leading-snug">{t(document.lead)}</p>
          <p className="mt-3 font-black">{t("Berlaku sejak 24 Desember 2026")}</p>
        </div>
        <div className="w-[190px] flex-none max-sm:hidden">
          <Cut name={document.art} width="100%" />
        </div>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <nav aria-label={t("Isi halaman")} data-board="1" className="k-card px-5 py-4 max-lg:hidden lg:sticky lg:top-6">
          <ul>
            {[...document.sections.map((section) => ({ id: section.id, title: t(section.title) })), { id: "kontak", title: contact }].map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="flex min-h-11 items-center py-1 font-black leading-tight underline-offset-4 hover:text-[#5B2BE0] hover:underline">
                  {item.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <main className="flex min-w-0 flex-col gap-5">
          {document.sections.map((section, index) => (
            <Board key={section.id} id={section.id} tone={TONES[index % TONES.length]} aria-labelledby={`${section.id}-judul`} className="scroll-mt-6 md:!px-9 md:!py-7">
              <h2 id={`${section.id}-judul`} className="eh-title text-[30px] md:text-[34px]">
                {t(section.title)}
              </h2>
              {section.text?.map((text) => (
                <p key={text} className="mt-2.5 text-lg">
                  {t(text)}
                </p>
              ))}
              {section.points ? (
                <ul className="mt-2.5 flex flex-col gap-2 text-lg">
                  {section.points.map((text) => (
                    <li key={text}>{t(text)}</li>
                  ))}
                </ul>
              ) : null}
            </Board>
          ))}
          <Board id="kontak" tone="#FFFFFF" aria-labelledby="kontak-judul" className="scroll-mt-6 md:!px-9 md:!py-7">
            <h2 id="kontak-judul" className="eh-title text-[30px] md:text-[34px]">
              {contact}
            </h2>
            <p className="mt-2.5 text-lg">{t("EduHub dikelola Hammad Studio. Kirim email kalau ada yang mau ditanyakan soal datamu atau halaman ini.")}</p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="eh-btn eh-btn-primary mt-4 max-w-full break-all">
              {CONTACT_EMAIL}
            </a>
          </Board>
        </main>
      </div>
      <Link href="/" className="eh-btn eh-btn-ink mt-2 self-center">
        {t("Ke halaman depan")}
      </Link>
    </PaperPage>
  );
}
