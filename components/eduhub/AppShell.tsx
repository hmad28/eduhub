"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartColumn, FileText, History, Compass, School, Trophy, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { applyReducedMotionToDocument, readLocalPreferences } from "./client-api";
import { Logo } from "./Logo";
import { AppBar, NavIcon, TabBar } from "./MobileBars";
import { EnergyPill } from "./Energy";
import { SaveLink } from "./guest";
import { RewardPills } from "./RewardPill";
import { useViewer } from "./Viewer";
import { useT } from "@/components/i18n/LocaleProvider";
import { SUBJECTS } from "@/lib/subjects";
import { msg } from "@/lib/i18n/translate";

const NAV = [
  { label: msg("Petualangan"), href: "/learn", icon: Compass },
  { label: msg("Pustaka"), href: "/learn/library", icon: BookOpen },
  { label: msg("Peringkat"), href: "/learn/leaderboard", icon: Trophy },
  { label: msg("Kelas"), href: "/learn/classes", icon: Users },
  { label: msg("Profil"), href: "/settings", icon: UserRound },
] as const;

/** Halaman satu tugas: tanpa navigasi supaya murid tidak terganggu. */
const FOCUS = /^\/learn\/(start|new|generations\/|adventures\/[^/]+\/play\/)/;

function activeHref(pathname: string): string {
  const match = NAV.filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  return match.sort((a, b) => b.href.length - a.href.length)[0]?.href ?? "";
}

/** Layar yang fokus ke satu urusan: di HP tab bawahnya disembunyikan supaya tombol utamanya kebagian tempat. */
const NO_TABS = /^\/(exam\/|learn\/classes\/[^/]+\/chat)/;
/** Chat punya kepala sendiri dengan nama kelas dan tombol kembali. */
const OWN_BAR = /^\/learn\/classes\/[^/]+\/chat/;

function screenFor(pathname: string, guest: boolean): { title?: string; back?: string } {
  if (pathname === "/learn") return {};
  if (pathname.startsWith("/exam/result")) return { title: msg("Hasil ujian"), back: guest ? "/exam/setup" : "/settings?tab=ujian" };
  if (pathname.startsWith("/exam")) return { title: msg("Latihan ujian"), back: "/learn" };
  if (pathname.startsWith("/learn/adventures/")) return { title: msg("Peta"), back: "/learn" };
  if (pathname.startsWith("/learn/subjects/")) return { title: SUBJECTS.find((item) => pathname.endsWith(`/${item.id}`))?.name, back: "/learn" };
  return { title: NAV.find((item) => item.href === pathname)?.label };
}

export function SideLink({
  href,
  label,
  icon: Icon,
  active,
  badge = 0,
}: {
  href: string;
  label: string;
  icon: typeof Compass;
  active?: boolean;
  /** Jumlah yang menunggu ditangani. */
  badge?: number;
}) {
  const t = useT();
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "eh-slide eh-up flex min-h-[52px] flex-none short:min-h-11 items-center gap-3.5 rounded-2xl border-[2.5px] px-4 font-extrabold",
        active
          ? "border-[#6346D9] bg-[#EEE9FF] text-[#4830A9]"
          : "border-transparent text-[#4A4C66] hover:bg-[#F4F4FA]"
      )}
    >
      <NavIcon icon={Icon} className="h-[26px] w-[26px]" />
      <span className="min-w-0 flex-1">{t(label)}</span>
      {badge ? <span className="grid h-6 min-w-6 flex-none place-items-center rounded-full bg-[#B52E47] px-1.5 text-sm font-black text-white">{badge}</span> : null}
    </Link>
  );
}

export function AppShell({
  children,
  isTeacher,
  isSuperadmin,
}: {
  children: ReactNode;
  isTeacher: boolean;
  isSuperadmin: boolean;
}) {
  const t = useT();
  const pathname = usePathname() ?? "";
  const active = activeHref(pathname);
  const guest = useViewer() === "guest";

  useEffect(() => {
    applyReducedMotionToDocument(readLocalPreferences().reducedMotion);
  }, []);

  if (FOCUS.test(pathname)) {
    return <div className="eh min-h-dvh overflow-x-clip bg-white">{children}</div>;
  }

  return (
    <div className={cn("eh eh-app min-h-dvh bg-white md:flex", NO_TABS.test(pathname) && "eh-no-tabs", OWN_BAR.test(pathname) && "eh-no-bar")}>
      <a href="#isi" className="eh-btn eh-btn-white fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0">
        {t("Lewati navigasi")}
      </a>
      <aside className="print:!hidden sticky top-0 hidden h-dvh w-[236px] flex-none flex-col border-r-[2.5px] border-[#ECEDF5] pt-[26px] short:pt-4 md:flex">
        <Link href="/learn" aria-label={t("EduHub, ke halaman belajar")} className="mb-6 ml-[18px] flex-none self-start rounded-xl px-3 short:mb-3">
          <Logo size={38} />
        </Link>
        {/* Logonya diam. Kalau layarnya pendek, cuma daftar menu ini yang bisa digulir. */}
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-[18px] pb-[26px] pt-1 [scrollbar-width:none] short:gap-1 short:pb-3">
        <nav aria-label={t("Navigasi belajar")} className="flex flex-col gap-1.5 short:gap-0.5">
          {NAV.map((item) => (
            <SideLink key={item.href} {...item} active={item.href === active} />
          ))}
        </nav>
        <div aria-hidden="true" className="mx-3 my-2.5 h-[2.5px] short:my-1 flex-none bg-[#ECEDF5]" />
        <SideLink href="/exam/setup" label={msg("Latihan ujian")} icon={FileText} active={pathname.startsWith("/exam")} />
        {isTeacher ? <SideLink href="/teacher" label={msg("Studio guru")} icon={School} /> : null}
        {isSuperadmin ? <SideLink href="/admin" label={msg("Superadmin")} icon={ChartColumn} /> : null}
        </div>
        {guest ? (
          <div className="mx-[18px] mb-5 flex flex-none flex-col gap-2.5 rounded-[20px] bg-[#EEE9FF] p-4 short:mb-3 short:p-3">
            <p className="text-base font-extrabold leading-snug">{t("Belum tersimpan. Masuk biar progresmu aman.")}</p>
            <SaveLink next={pathname} className="eh-btn eh-btn-primary eh-btn-sm w-full">
              {t("Masuk")}
            </SaveLink>
          </div>
        ) : null}
      </aside>

      <div className="min-w-0 flex-1 pb-[var(--tabs,0px)] print:!pb-0">
        {OWN_BAR.test(pathname) ? null : (
          <AppBar {...screenFor(pathname, guest)} homeHref="/learn" homeLabel={msg("EduHub, ke halaman belajar")}>
            {guest ? (
              pathname === "/settings" ? null : (
                <div className="flex flex-none items-center gap-2">
                  {pathname === "/learn" ? <EnergyPill /> : null}
                  <SaveLink next={pathname} className="eh-btn eh-btn-primary eh-btn-sm !min-h-11 flex-none !px-4">
                    {t("Masuk")}
                  </SaveLink>
                </div>
              )
            ) : pathname.startsWith("/exam/setup") ? (
              <Link href="/settings?tab=ujian" aria-label={t("Riwayat ujian")} className="-mr-2 grid h-11 w-11 flex-none place-items-center rounded-full text-[#4830A9] active:bg-[#F1F1F8]">
                <History aria-hidden="true" className="h-6 w-6" strokeWidth={2.6} />
              </Link>
            ) : pathname.startsWith("/exam") || pathname.startsWith("/learn/subjects/") ? null : (
              <div className="flex flex-none items-center gap-1.5">
                <EnergyPill />
                <Link href="/learn/leaderboard" aria-label={t("XP dan hari belajarmu, buka peringkat")} className="flex min-h-11 flex-none items-center rounded-full">
                  <RewardPills short className="!gap-1.5 [&>span]:!h-9 [&>span]:!min-h-9 [&>span]:gap-1 [&>span]:px-2.5" />
                </Link>
              </div>
            )}
          </AppBar>
        )}
        <main id="isi" tabIndex={-1} className="relative overflow-x-clip outline-none">
          {children}
        </main>
      </div>

      {NO_TABS.test(pathname) ? null : (
        <TabBar label={t("Navigasi bawah")} tabs={NAV.map((item) => ({ ...item, active: item.href === active }))} />
      )}
    </div>
  );
}
