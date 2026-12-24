"use client";

import { FullScreen } from "@/components/eduhub/FullScreen";
import { useT } from "@/components/i18n/LocaleProvider";

export default function Loading() {
  const t = useT();
  return <FullScreen role="status" mood="walk" title={t("Sebentar, ya")} />;
}
