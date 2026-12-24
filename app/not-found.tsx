"use client";

import Link from "next/link";
import { FullScreen } from "@/components/eduhub/FullScreen";
import { useT } from "@/components/i18n/LocaleProvider";

export default function NotFound() {
  const t = useT();
  return (
    <FullScreen
      mood="explore"
      title={t("Halamannya nggak ketemu")}
      action={
        <Link href="/" className="eh-btn eh-btn-primary">
          {t("Ke beranda")}
        </Link>
      }
    >
      {t("Mungkin alamatnya salah ketik, atau halamannya sudah dipindah.")}
    </FullScreen>
  );
}
