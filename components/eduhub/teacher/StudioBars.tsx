"use client";

import { useRef, type ReactNode } from "react";
import { PaperLayers } from "@/components/kertas/parts";
import { usePaperPlay } from "@/components/kertas/usePaperPlay";
import { usePathname, useSearchParams } from "next/navigation";
import { ChartColumn, Compass, Map, School, UserRound } from "lucide-react";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { AppBar, TabBar } from "../MobileBars";

const isChat = (pathname: string) => /^\/teacher\/classes\/[^/]+\/chat/.test(pathname);

const PAPERS = ["#FFB56B", "#FFD79A", "#FFF3DC"] as const;

/** Kerangka studio guru dan superadmin: kertas krem berlapis di belakang isinya. */
export function StudioFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const root = useRef<HTMLDivElement>(null);
  const { bubble } = usePaperPlay(root);
  const admin = pathname.startsWith("/admin");
  return (
    <div ref={root} className={cn("eh krt eh-app relative min-h-dvh pb-[var(--tabs,0px)]", isChat(pathname) && "eh-no-tabs eh-no-bar")} style={{ background: admin ? PAPERS[2] : PAPERS[0] }}>
      {bubble}
      {admin ? null : (
        <div className="print:hidden">
          <div className="max-md:hidden">
            <PaperLayers papers={PAPERS} phase={2.2} openTop plain />
          </div>
          <div className="md:hidden">
            <PaperLayers papers={PAPERS} phase={2.2} compact openTop plain />
          </div>
        </div>
      )}
      <div className="relative">{children}</div>
    </div>
  );
}

export function StudioAppBar() {
  const pathname = usePathname() ?? "";
  const adventures = useSearchParams().get("tab") === "petualangan";
  if (isChat(pathname)) return null;
  const screen = pathname.startsWith("/admin")
    ? { title: msg("Superadmin") }
    : pathname.startsWith("/teacher/classes/")
      ? { title: msg("Kelas"), back: "/teacher" }
      : pathname.startsWith("/teacher/adventures/")
        ? { title: msg("Tinjau draf"), back: "/teacher?tab=petualangan" }
        : { title: adventures ? msg("Petualangan") : msg("Studio guru") };
  return <AppBar {...screen} homeHref="/teacher" homeLabel={msg("Studio guru EduHub")} />;
}

/** Tab bawah studio guru dan superadmin di HP. Keluar dari akun ada di Profil. */
export function StudioTabs({ isTeacher, isSuperadmin }: { isTeacher: boolean; isSuperadmin: boolean }) {
  const t = useT();
  const pathname = usePathname() ?? "";
  const tab = useSearchParams().get("tab");
  const adventures = pathname.startsWith("/teacher/adventures/") || (pathname === "/teacher" && tab === "petualangan");
  if (isChat(pathname)) return null;
  return (
    <TabBar
      label={t("Navigasi bawah")}
      tabs={[
        ...(isTeacher
          ? [
              { href: "/teacher", label: msg("Kelas"), icon: School, active: pathname.startsWith("/teacher") && !adventures },
              { href: "/teacher?tab=petualangan", label: msg("Petualangan"), icon: Map, active: adventures },
            ]
          : []),
        ...(isSuperadmin ? [{ href: "/admin", label: msg("Superadmin"), icon: ChartColumn, active: pathname.startsWith("/admin") }] : []),
        { href: "/learn", label: msg("Belajar"), icon: Compass, active: false },
        { href: "/settings", label: msg("Profil"), icon: UserRound, active: false },
      ]}
    />
  );
}
