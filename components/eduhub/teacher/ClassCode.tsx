"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/LocaleProvider";

/** Kode hanya terlihat saat baru dibuat karena server cuma menyimpan sidiknya. */
export function ClassCode({ code }: { code: string }) {
  const t = useT();
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2200);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <div role="status" className="eh-pop flex flex-wrap items-center gap-4 rounded-[20px] bg-[#EEE9FF] py-3 pl-[22px] pr-3.5">
      <div className="min-w-0 flex-1">
        <div className="text-base text-[#3A3B57]">{t("Kode kelas. Catat sekarang, nanti nggak ditampilkan lagi.")}</div>
        <div className="eh-title select-all text-[28px] tracking-[.1em]">{code}</div>
      </div>
      <button
        type="button"
        onClick={() =>
          navigator.clipboard.writeText(code).then(
            () => setCopied("yes"),
            () => setCopied("no")
          )
        }
        className="eh-btn eh-btn-white eh-btn-sm min-w-[116px]"
      >
        {copied === "yes" ? t("Tersalin") : copied === "no" ? t("Salin manual") : t("Salin")}
      </button>
    </div>
  );
}
