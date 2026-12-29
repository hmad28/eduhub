"use client";

import { FileText, GraduationCap, ShieldCheck } from "lucide-react";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { useT } from "@/components/i18n/LocaleProvider";
import { ListRow, RowGroup } from "./ListRow";

export function GuestMenu() {
  const t = useT();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-extrabold">{t("Bahasa")}</span>
        <LanguageSwitch full />
      </div>
      <RowGroup>
        <ListRow icon={GraduationCap} label={t("Ganti kelas")} href="/learn/start" />
        <ListRow icon={ShieldCheck} label={t("Kebijakan privasi")} href="/privacy" />
        <ListRow icon={FileText} label={t("Syarat pakai")} href="/terms" />
      </RowGroup>
    </>
  );
}
