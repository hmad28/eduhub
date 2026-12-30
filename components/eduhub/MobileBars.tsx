"use client";

import type { ReactNode } from "react";
import Link, { useLinkStatus } from "next/link";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/LocaleProvider";
import { Logo } from "./Logo";

/*
 * Bilah aplikasi di HP. Tingginya tercatat di globals.css (--appbar dan --tabs),
 * jadi layar yang butuh tinggi panel cukup memakai var(--bars).
 */

/** Ikonnya langsung bergerak begitu ditekan, walau halamannya masih di jalan. */
export function NavIcon({ icon: Icon, className }: { icon: LucideIcon; className: string }) {
  const { pending } = useLinkStatus();
  return <Icon aria-hidden="true" className={cn("flex-none", className, pending && "eh-tap text-[#5B2BE0]")} strokeWidth={2.6} />;
}

/** Layar utama menampilkan judulnya, layar turunan ditambah tombol kembali. Tanpa judul berarti logo. */
export function AppBar({ title, back, homeHref, homeLabel, children }: { title?: string; back?: string; homeHref: string; homeLabel: string; children?: ReactNode }) {
  const t = useT();
  return (
    <header className="print:!hidden sticky top-0 z-20 flex h-[var(--appbar)] items-center justify-between gap-2 bg-[#3A1794] px-4 text-white max-[389px]:px-2.5 pt-[env(safe-area-inset-top)] md:hidden">
      <div className="flex min-w-0 items-center gap-1">
        {back ? (
          <Link href={back} aria-label={t("Kembali")} className="-ml-2.5 grid h-11 w-11 flex-none place-items-center rounded-full active:bg-white/20">
            <ArrowLeft aria-hidden="true" className="h-6 w-6" strokeWidth={3} />
          </Link>
        ) : null}
        {title ? (
          // Judul resminya ada di <h1> halaman, jadi yang ini tidak dibaca dua kali.
          <div aria-hidden="true" className="eh-title truncate text-[24px] !leading-tight">
            {t(title)}
          </div>
        ) : (
          <Link href={homeHref} aria-label={t(homeLabel)} className="flex min-h-11 items-center rounded-full bg-white pl-2.5 pr-3.5">
            <Logo size={24} />
          </Link>
        )}
      </div>
      {children}
    </header>
  );
}

export interface Tab {
  href: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
}

export function TabBar({ label, tabs }: { label: string; tabs: Tab[] }) {
  const t = useT();
  return (
    <nav
      aria-label={label}
      className="print:!hidden fixed inset-x-0 bottom-0 z-30 flex h-[var(--tabs)] border-t-2 border-[#EFE8D6] bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {tabs.map(({ href, label: name, icon, active }) => (
        <Link
          key={href}
          href={href}
          aria-current={active ? "page" : undefined}
          className={cn("group flex min-w-0 flex-1 select-none flex-col items-center justify-center gap-0.5 text-[clamp(10.5px,3.1vw,12px)] font-extrabold tracking-[-.01em]", active ? "text-[#4A1FB8]" : "text-[#5B4A80]")}
        >
          <span className={cn("grid h-8 w-[60px] max-w-full place-items-center rounded-full transition-colors", active ? "bg-[#E6DEFF]" : "group-active:bg-[#F1F1F8]")}>
            <NavIcon icon={icon} className="h-6 w-6" />
          </span>
          <span className="max-w-full truncate">{t(name)}</span>
        </Link>
      ))}
    </nav>
  );
}
