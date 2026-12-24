"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { applyReducedMotionToDocument, readLocalPreferences } from "@/components/eduhub/client-api";
import { Logo } from "@/components/eduhub/Logo";

const LINKS = [
  { href: "#cara", label: "Cara kerja" },
  { href: "#coba", label: "Coba soal" },
  { href: "#guru", label: "Untuk guru" },
];

export function LandingHeader() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    applyReducedMotionToDocument(readLocalPreferences().reducedMotion);
  }, []);
  const link = "flex min-h-11 items-center rounded-full px-4 font-extrabold hover:bg-[#EEE9FF]";
  return (
    <header
      className="sticky top-3 z-40 mx-3 md:top-5 md:mx-6"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <div className="mx-auto max-w-[1120px] rounded-[30px] bg-white px-3 py-2 shadow-[0_10px_34px_rgba(36,36,58,0.14)] md:px-4">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" aria-label="EduHub, beranda" className="flex min-h-11 items-center rounded-xl px-2">
            <Logo size={34} />
          </Link>
          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
            {LINKS.map((item) => (
              <a key={item.href} href={item.href} className={link}>
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1.5">
            <Link href="/login" className={`${link} max-md:!hidden`}>
              Masuk
            </Link>
            <Link href="/learn" className="flex min-h-11 items-center rounded-full bg-[#6346D9] px-5 font-black text-white hover:bg-[#5539C7] md:px-6">
              Mulai
            </Link>
            <button
              type="button"
              aria-expanded={open}
              aria-controls="menu-utama"
              aria-label={open ? "Tutup menu" : "Buka menu"}
              onClick={() => setOpen(!open)}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full md:hidden"
            >
              {open ? <X aria-hidden="true" className="h-7 w-7" strokeWidth={3} /> : <Menu aria-hidden="true" className="h-7 w-7" strokeWidth={3} />}
            </button>
          </div>
        </div>
        {open ? (
          <nav id="menu-utama" aria-label="Menu" className="eh-pop flex flex-col pb-2 pt-1 md:hidden">
            {LINKS.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setOpen(false)} className={`${link} min-h-[52px] text-lg`}>
                {item.label}
              </a>
            ))}
            <Link href="/login" className={`${link} min-h-[52px] text-lg`}>
              Masuk
            </Link>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
