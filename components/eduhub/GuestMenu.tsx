"use client";

import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { useT } from "@/components/i18n/LocaleProvider";
import { Board } from "@/components/kertas/kit";
import Link from "next/link";
import { SettingRow } from "./ui";

export function GuestMenu() {
  const t = useT();
  return (
    <Board>
      <h2 className="eh-title mb-2.5 text-[28px]">{t("Pengaturan")}</h2>
      <SettingRow art="rumah" label={t("Kelas")} description={t("Biar materinya pas. Bisa diganti kapan aja.")}>
        <Link href="/learn/start" className="eh-btn eh-btn-ink eh-btn-sm">
          {t("Ganti kelas")}
        </Link>
      </SettingRow>
      <SettingRow art="hai" label={t("Bahasa")}>
        <LanguageSwitch full />
      </SettingRow>
      <SettingRow art="peti" label={t("Privasi")}>
        <span className="flex flex-wrap gap-x-5">
          <Link href="/privacy" className="eh-link flex min-h-11 items-center">
            {t("Kebijakan privasi")}
          </Link>
          <Link href="/terms" className="eh-link flex min-h-11 items-center">
            {t("Syarat pakai")}
          </Link>
        </span>
      </SettingRow>
    </Board>
  );
}
