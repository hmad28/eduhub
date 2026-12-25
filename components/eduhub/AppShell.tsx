"use client";

import { useEffect, type ReactNode } from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartColumn, FileText, Compass, School, Trophy, UserRound, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { applyReducedMotionToDocument, readLocalPreferences } from "./client-api";
import { Logo } from "./Logo";
import { RewardPills } from "./RewardPill";
import { useT } from "@/components/i18n/LocaleProvider";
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

/** Ikonnya langsung bergerak begitu ditekan, walau halamannya masih di jalan. */
function NavIcon({ icon: Icon, className }: { icon: typeof Compass; className: string }) {
  const { pending } = useLinkStatus();
  return <Icon aria-hidden="true" className={cn("flex-none", className, pending && "eh-tap text-[#6346D9]")} strokeWidth={2.6} />;
}

function SideLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof Compass;
  active?: boolean;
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
      {t(label)}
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

  useEffect(() => {
    applyReducedMotionToDocument(readLocalPreferences().reducedMotion);
  }, []);

  if (FOCUS.test(pathname)) {
    return <div className="eh min-h-dvh overflow-x-clip bg-white">{children}</div>;
  }

  return (
    <div className="eh min-h-dvh bg-white md:flex">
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
      </aside>

      <div className="min-w-0 flex-1 pb-[calc(66px+env(safe-area-inset-bottom))] md:pb-0">
        <header className="print:!hidden sticky top-0 z-20 flex items-center justify-between gap-2 rounded-b-3xl bg-white px-4 py-2.5 shadow-[0_8px_24px_rgba(36,36,58,0.1)] md:hidden">
          <Link href="/learn" aria-label={t("EduHub, ke halaman belajar")} className="flex min-h-11 items-center rounded-xl">
            <Logo size={30} />
          </Link>
          <RewardPills className="text-sm [&>span]:px-2.5" />
        </header>
        <main id="isi" tabIndex={-1} className="relative overflow-x-clip outline-none max-md:[--bars:calc(130px+env(safe-area-inset-bottom))]">
          {children}
        </main>
      </div>

      <nav
        aria-label={t("Navigasi bawah")}
        className="print:!hidden fixed inset-x-0 bottom-0 z-30 flex border-t-[2.5px] border-[#DADBEA] bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={href === active ? "page" : undefined}
            className={cn(
              "eh-up flex min-h-[62px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-xs font-extrabold",
              href === active ? "text-[#4830A9]" : "text-[#5A5D75]"
            )}
          >
            <NavIcon icon={Icon} className="h-[25px] w-[25px]" />
            <span className="max-w-full truncate">{t(label)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
