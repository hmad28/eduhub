"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { applyReducedMotionToDocument, readLocalPreferences } from "@/components/eduhub/client-api";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/eduhub/Logo";

const LINKS = [
  { href: "#siapa", label: msg("Untuk siapa") },
  { href: "#cara", label: msg("Cara kerja") },
  { href: "#sumber", label: msg("Sumber materi") },
  { href: "#guru", label: msg("Untuk guru") },
];

const SECTIONS = LINKS.map((item) => item.href.slice(1));

/** Kepala halaman mengecil setelah digulir, dan menandai bagian yang sedang dibaca. */
function useScrollState() {
  const [state, setState] = useState({ stuck: false, section: "" });
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const section =
        SECTIONS.findLast((id) => {
          const box = document.getElementById(id)?.getBoundingClientRect();
          return box && box.top < innerHeight * 0.4 && box.bottom > innerHeight * 0.3;
        }) ?? "";
      const stuck = scrollY > 80;
      setState((old) => (old.stuck === stuck && old.section === section ? old : { stuck, section }));
    };
    const queue = () => {
      frame ||= requestAnimationFrame(read);
    };
    queue();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
    };
  }, []);
  return state;
}

export function LandingHeader() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const { stuck, section } = useScrollState();
  useEffect(() => {
    applyReducedMotionToDocument(readLocalPreferences().reducedMotion);
  }, []);
  const link = "flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-[17px] font-extrabold transition-colors hover:bg-[#F1F1F8] xl:px-4";
  const row = "flex min-h-[54px] items-center rounded-2xl px-[18px] text-[19px] font-extrabold hover:bg-[#F1F1F8]";
  return (
    <header
      className="sticky top-3 z-40 mx-4 h-0 md:top-4"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          menuBtnRef.current?.focus();
        }
      }}
    >
      <div data-stuck={stuck} className="eh-bar mx-auto flex h-16 items-center justify-between md:h-[72px] gap-3 rounded-full bg-white pl-[18px] pr-2 md:pl-6 md:pr-3">
        <Link href="/" aria-label={t("EduHub, beranda")} className="flex min-h-11 items-center rounded-xl">
          <Logo size={34} />
        </Link>
        <nav aria-label={t("Navigasi utama")} className="hidden items-center gap-1 lg:flex">
          {LINKS.map((item) => {
            const on = item.href === `#${section}`;
            return (
              <a key={item.href} href={item.href} aria-current={on ? "true" : undefined} className={cn(link, on && "bg-[#EEE9FF] text-[#4830A9] hover:bg-[#EEE9FF]")}>
                {t(item.label)}
              </a>
            );
          })}
        </nav>
        <div className="flex items-center gap-1.5">
          <LanguageSwitch className="max-lg:hidden" />
          <Link href="/login" className={cn(link, "max-lg:hidden")}>
            {t("Masuk")}
          </Link>
          <Link href="/learn" className="eh-go flex min-h-12 items-center rounded-full bg-[#6346D9] px-6 text-[17px] font-black text-white">
            {t("Mulai")}
          </Link>
          <button
            ref={menuBtnRef}
            type="button"
            aria-expanded={open}
            aria-controls="menu-utama"
            aria-label={open ? t("Tutup menu") : t("Buka menu")}
            onClick={() => setOpen(!open)}
            className="grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-[#F1F1F8] lg:hidden"
          >
            {open ? <X aria-hidden="true" className="h-7 w-7" strokeWidth={3} /> : <Menu aria-hidden="true" className="h-7 w-7" strokeWidth={3} />}
          </button>
        </div>
      </div>
      {open ? (
        <nav id="menu-utama" aria-label={t("Menu")} className="eh-menu mt-2.5 flex flex-col rounded-[28px] bg-white p-3 shadow-[0_18px_50px_rgba(36,36,58,.22)] lg:hidden">
          {LINKS.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setOpen(false)} className={row}>
              {t(item.label)}
            </a>
          ))}
          <LanguageSwitch full className="mx-1 mt-2" />
          <Link href="/login" className="mt-3 flex min-h-[54px] items-center justify-center rounded-2xl bg-[#EEE9FF] text-[19px] font-black text-[#4830A9] hover:bg-[#E2DBFF]">
            {t("Masuk")}
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
