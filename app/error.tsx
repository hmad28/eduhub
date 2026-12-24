"use client";

import { useEffect } from "react";
import Link from "next/link";
import { FullScreen } from "@/components/eduhub/FullScreen";
import { useT } from "@/components/i18n/LocaleProvider";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);
  return (
    <FullScreen
      role="alert"
      mood="encourage"
      title={t("Ada yang macet")}
      action={
        <>
          <button type="button" onClick={reset} className="eh-btn eh-btn-primary">
            {t("Coba lagi")}
          </button>
          <Link href="/" className="eh-btn eh-btn-white">
            {t("Ke beranda")}
          </Link>
        </>
      }
    >
      <p>{t("Halaman ini gagal dibuka. Coba lagi, ya.")}</p>
      {error.digest ? <p className="mt-1 text-base">{t("Kode masalah: {code}", { code: error.digest })}</p> : null}
    </FullScreen>
  );
}
