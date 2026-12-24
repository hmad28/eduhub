"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { FormError } from "@/components/eduhub/ui";
import { useT } from "@/components/i18n/LocaleProvider";

/** Tanpa kunci Google, tombolnya disembunyikan di produksi dan menjelaskan sebabnya saat pengembangan. */
export function GoogleSignIn({ label, nextPath, ready }: { label: string; nextPath: string; ready: boolean }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!ready && process.env.NODE_ENV === "production") return null;

  async function start() {
    if (!ready) return setError(t("Google belum aktif. Isi AUTH_GOOGLE_ID dan AUTH_GOOGLE_SECRET di .env.local dulu."));
    setBusy(true);
    try {
      await signIn("google", { redirectTo: nextPath });
    } catch {
      setError(t("Tidak bisa terhubung ke Google. Coba lagi."));
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" disabled={busy} onClick={() => void start()} className="eh-btn eh-btn-white w-full">
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
          <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.83Z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
        </svg>
        {busy ? t("Membuka Google") : label}
      </button>
      <FormError>{error}</FormError>
      <div className="flex items-center gap-3 text-base text-[#4A4C66]">
        <span aria-hidden="true" className="h-0.5 flex-1 bg-[#ECEDF5]" />
        {t("atau pakai email")}
        <span aria-hidden="true" className="h-0.5 flex-1 bg-[#ECEDF5]" />
      </div>
    </>
  );
}
