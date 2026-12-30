"use client";

import { useEffect } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { applyReducedMotionToDocument, readLocalPreferences } from "../client-api";
import { Logo } from "../Logo";
import { useT } from "@/components/i18n/LocaleProvider";

export function TeacherHeader({ name }: { name: string }) {
  const t = useT();
  useEffect(() => {
    applyReducedMotionToDocument(readLocalPreferences().reducedMotion);
  }, []);
  return (
    <header className="sticky top-0 z-20 bg-[#3A1794] text-white print:static max-md:hidden">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-4 md:px-[50px]">
        <Link href="/teacher" aria-label={t("Studio guru EduHub")} className="k-logo min-h-11 items-center rounded-full bg-white pl-3 pr-4">
          <Logo size={24} />
        </Link>
        <div className="flex flex-wrap items-center gap-x-5 font-black">
          <span className="max-sm:hidden">{name}</span>
          <Link href="/learn/library" className="flex min-h-11 items-center underline-offset-4 hover:underline">
            {t("Pustaka")}
          </Link>
          <button type="button" onClick={() => void signOut({ callbackUrl: "/" })} className="min-h-11 cursor-pointer underline-offset-4 hover:underline">
            {t("Keluar")}
          </button>
        </div>
      </div>
    </header>
  );
}
