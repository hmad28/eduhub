"use client";

import { useEffect } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { applyReducedMotionToDocument, readLocalPreferences } from "../client-api";
import { Logo } from "../Logo";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";

/** Kepala halaman kerja, dipakai studio guru dan superadmin. */
export function TeacherHeader({
  name,
  homeHref = "/teacher",
  homeLabel = msg("Studio guru EduHub"),
  linkHref = "/learn/library",
  linkLabel = msg("Pustaka"),
}: {
  name: string;
  homeHref?: string;
  homeLabel?: string;
  linkHref?: string;
  linkLabel?: string;
}) {
  const t = useT();
  useEffect(() => {
    applyReducedMotionToDocument(readLocalPreferences().reducedMotion);
  }, []);
  return (
    <header className="sticky top-0 z-20 border-b-[2.5px] border-[#ECEDF5] bg-white print:static max-md:hidden">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3 md:px-7">
        <Link href={homeHref} aria-label={t(homeLabel)} className="flex min-h-11 items-center rounded-xl">
          <Logo size={34} />
        </Link>
        <div className="flex flex-wrap items-center gap-x-5 font-extrabold">
          <span className="max-sm:hidden">{name}</span>
          <Link href={linkHref} className="flex min-h-11 items-center underline underline-offset-4">
            {t(linkLabel)}
          </Link>
          <button type="button" onClick={() => void signOut({ callbackUrl: "/" })} className="min-h-11 cursor-pointer underline underline-offset-4">
            {t("Keluar")}
          </button>
        </div>
      </div>
    </header>
  );
}
