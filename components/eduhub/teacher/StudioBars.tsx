"use client";

import type { ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ChartColumn, Compass, Map, School, UserRound } from "lucide-react";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { AppBar, TabBar } from "../MobileBars";

const isChat = (pathname: string) => /^\/teacher\/classes\/[^/]+\/chat/.test(pathname);

export function StudioFrame({ children }: { children: ReactNode }) {
  const chat = isChat(usePathname() ?? "");
  return <div className={cn("eh eh-app min-h-dvh bg-white pb-[var(--tabs,0px)]", chat && "eh-no-tabs eh-no-bar")}>{children}</div>;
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
