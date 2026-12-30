"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { applyReducedMotionToDocument, readLocalPreferences } from "./client-api";
import { Logo } from "./Logo";
import { BookMark, BookTabs } from "./BookMenu";
import { ADMIN_MARK, EXAM_MARK, MARKS, TEACHER_MARK, markFor } from "./marks";
import { AppBar, NavIcon } from "./MobileBars";
import { EnergyPill } from "./Energy";
import { SaveLink } from "./guest";
import { RewardPills } from "./RewardPill";
import { useViewer } from "./Viewer";
import { useT } from "@/components/i18n/LocaleProvider";
import { Cut, PaperLayers } from "@/components/kertas/parts";
import { usePaperPlay } from "@/components/kertas/usePaperPlay";
import { SUBJECTS } from "@/lib/subjects";
import { msg } from "@/lib/i18n/translate";

/** Halaman satu tugas: tanpa navigasi supaya murid tidak terganggu. */
const FOCUS = /^\/learn\/(start|new|generations\/|adventures\/[^/]+\/play\/)/;

/** Layar yang fokus ke satu urusan: di HP tab bawahnya disembunyikan supaya tombol utamanya kebagian tempat. */
const NO_TABS = /^\/(exam\/|learn\/classes\/[^/]+\/chat)/;
/** Chat punya kepala sendiri dengan nama kelas dan tombol kembali. */
const OWN_BAR = /^\/learn\/classes\/[^/]+\/chat/;

function screenFor(pathname: string, guest: boolean): { title?: string; back?: string } {
  if (pathname === "/learn") return {};
  if (pathname.startsWith("/exam/result")) return { title: msg("Hasil ujian"), back: guest ? "/exam/setup" : "/settings?tab=ujian" };
  if (pathname.startsWith("/exam")) return { back: "/learn" };
  if (pathname.startsWith("/learn/adventures/")) return { title: msg("Peta"), back: "/learn" };
  if (pathname.startsWith("/learn/subjects/")) return { title: SUBJECTS.find((item) => pathname.endsWith(`/${item.id}`))?.name, back: "/learn" };
  // Halaman menu utama menulis judulnya sendiri, jadi bilahnya cukup logo.
  return {};
}

/** Baris menu panel superadmin. */
export function SideLink({
  href,
  label,
  icon: Icon,
  active,
  badge = 0,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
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
        "ml-5 flex min-h-[52px] flex-none items-center gap-3 rounded-l-[17px] px-3.5 font-black transition-colors short:min-h-11",
        active ? "bg-[#FFF3DC] text-[#24143F]" : "text-white hover:bg-[#5B2BE0]"
      )}
    >
      <NavIcon icon={Icon} className="h-6 w-6" />
      <span className="min-w-0 flex-1">{t(label)}</span>
      {badge ? <span className="grid h-6 min-w-6 flex-none place-items-center rounded-full bg-[#FFD23F] px-1.5 text-sm font-black text-[#24143F]">{badge}</span> : null}
    </Link>
  );
}

interface ShellProps {
  children: ReactNode;
  isTeacher: boolean;
  isSuperadmin: boolean;
}

export function AppShell({ children, ...access }: ShellProps) {
  const pathname = usePathname() ?? "";

  useEffect(() => {
    applyReducedMotionToDocument(readLocalPreferences().reducedMotion);
  }, []);

  if (FOCUS.test(pathname)) {
    return <div className="eh krt min-h-dvh overflow-x-clip">{children}</div>;
  }
  return <BookShell {...access}>{children}</BookShell>;
}

/** Terpisah dari AppShell supaya animasinya dipasang lagi setiap kali murid kembali dari halaman tanpa menu. */
function BookShell({ children, isTeacher, isSuperadmin }: ShellProps) {
  const t = useT();
  const pathname = usePathname() ?? "";
  const mark = markFor(pathname);
  const root = useRef<HTMLDivElement>(null);
  const { bubble } = usePaperPlay(root);
  const guest = useViewer() === "guest";

  return (
    <div ref={root} className={cn("eh krt eh-app min-h-dvh md:flex", NO_TABS.test(pathname) && "eh-no-tabs", OWN_BAR.test(pathname) && "eh-no-bar")} style={{ background: mark.papers[0] }}>
      <a href="#isi" className="eh-btn eh-btn-white fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0">
        {t("Lewati navigasi")}
      </a>
      {bubble}
      <aside className="k-side print:!hidden max-md:hidden">
        <div className="sticky top-0 flex h-dvh flex-col pt-[26px] short:pt-4">
          <Link href="/" aria-label={t("EduHub, ke halaman depan")} className="k-logo mb-6 ml-5 flex-none min-h-11 items-center self-start rounded-full bg-white pl-3 pr-4 short:mb-3">
            <Logo size={26} />
          </Link>
          {/* Logonya diam. Kalau layarnya pendek, cuma daftar menu ini yang bisa digulir. */}
          <div className="flex min-h-0 flex-1 flex-col gap-[9px] overflow-y-auto overflow-x-clip overscroll-contain pb-6 pt-1 [scrollbar-width:none] short:gap-1.5 short:pb-3">
            <nav aria-label={t("Navigasi belajar")} className="contents">
              {MARKS.map((item) => (
                <BookMark key={item.href} mark={item} active={item === mark} />
              ))}
              <BookMark mark={EXAM_MARK} active={mark === EXAM_MARK} className="mt-[22px] short:mt-2" />
              {isTeacher ? <BookMark mark={TEACHER_MARK} active={false} /> : null}
              {isSuperadmin ? <BookMark mark={ADMIN_MARK} active={false} /> : null}
            </nav>
            {guest ? null : (
              <div className="mx-auto mt-auto pt-8 [@media(max-height:820px)]:hidden">
                <Cut name="r_baca" width={138} />
              </div>
            )}
          </div>
          {guest ? (
            <div className="mx-5 mb-5 flex flex-none flex-col gap-2.5 rounded-[22px] bg-white p-4 short:mb-3 short:p-3">
              <p className="text-base font-extrabold leading-snug">{t("Belum tersimpan. Masuk biar progresmu aman.")}</p>
              <SaveLink next={pathname} className="eh-btn eh-btn-gold eh-btn-sm w-full">
                {t("Masuk")}
              </SaveLink>
            </div>
          ) : null}
        </div>
      </aside>

      <div className="min-w-0 flex-1 pb-[var(--tabs,0px)] print:!pb-0">
        {OWN_BAR.test(pathname) ? null : (
          <AppBar {...screenFor(pathname, guest)} homeHref="/learn" homeLabel={msg("EduHub, ke halaman belajar")}>
            {guest ? (
              pathname === "/settings" ? null : (
                <div className="flex flex-none items-center gap-2">
                  {pathname === "/learn" ? <EnergyPill /> : null}
                  <SaveLink next={pathname} className="eh-btn eh-btn-gold eh-btn-sm !min-h-11 flex-none !px-4">
                    {t("Masuk")}
                  </SaveLink>
                </div>
              )
            ) : pathname.startsWith("/exam/setup") ? (
              <Link href="/settings?tab=ujian" aria-label={t("Riwayat ujian")} className="-mr-2 grid h-11 w-11 flex-none place-items-center rounded-full text-white active:bg-white/20">
                <History aria-hidden="true" className="h-6 w-6" strokeWidth={2.6} />
              </Link>
            ) : pathname.startsWith("/exam") || pathname.startsWith("/learn/subjects/") ? null : (
              <div className="flex flex-none items-center gap-1.5 max-[389px]:gap-1">
                <EnergyPill className="max-[389px]:!gap-1 max-[389px]:!pl-1.5 max-[389px]:!pr-2.5" />
                <Link href="/learn/leaderboard" className="relative flex min-h-11 flex-none items-center rounded-full">
                  <span className="sr-only">{t("XP dan hari belajarmu, buka peringkat")}</span>
                  <RewardPills short className="!gap-1.5 [&>span]:!h-9 [&>span]:!min-h-9 [&>span]:gap-1 [&>span]:px-2.5" />
                </Link>
              </div>
            )}
          </AppBar>
        )}
        <main id="isi" tabIndex={-1} className="relative min-h-[calc(100dvh-var(--bars,0px))] overflow-x-clip outline-none" style={{ color: mark.ink }}>
          <div className="print:hidden">
            <div className="max-md:hidden">
              <PaperLayers papers={mark.papers} phase={mark.phase} openTop />
            </div>
            <div className="md:hidden">
              <PaperLayers papers={mark.papers} phase={mark.phase} compact openTop />
            </div>
          </div>
          <div className="relative">{children}</div>
        </main>
      </div>

      {NO_TABS.test(pathname) ? null : (
        <BookTabs marks={MARKS} active={mark.href} />
      )}
    </div>
  );
}
