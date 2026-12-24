"use client";

import { StateMessage } from "@/components/eduhub/ui";
import { useT } from "@/components/i18n/LocaleProvider";

export default function Loading() {
  const t = useT();
  return <StateMessage role="status" title={t("Sebentar, ya")} className="py-24" />;
}
