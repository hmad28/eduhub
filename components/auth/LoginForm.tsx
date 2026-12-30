"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { forgetSeenData } from "@/components/eduhub/api";
import { AlertBanner } from "@/components/eduhub/ui";
import { AuthField, PasswordField } from "./AuthFields";
import { AuthShell } from "./AuthShell";
import { GoogleSignIn } from "./GoogleSignIn";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";

const URL_ERRORS: Record<string, { title: string; text: string }> = {
  OAuthAccountNotLinked: {
    title: msg("Email itu sudah punya akun EduHub"),
    text: msg("Akunnya dibuat pakai kata sandi, jadi belum bisa dibuka lewat Google. Masuk pakai email dan kata sandinya di bawah."),
  },
  AccessDenied: { title: msg("Google nggak jadi dipakai"), text: msg("Izinnya belum diberikan. Coba lagi, atau masuk pakai email.") },
};
const GOOGLE_FAILED = { title: msg("Gagal masuk"), text: msg("Ada kendala waktu menghubungi Google. Coba lagi, atau masuk pakai email.") };

export function LoginForm({
  urlError,
  nextPath = "/learn",
  googleReady,
}: {
  urlError?: string;
  nextPath?: string;
  googleReady: boolean;
}) {
  const t = useT();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [googleError, setGoogleError] = useState(urlError ? (URL_ERRORS[urlError] ?? GOOGLE_FAILED) : null);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setGoogleError(null);
    setLoading(true);
    try {
      forgetSeenData();
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) {
        setError(t("Email atau kata sandinya belum cocok, atau terlalu banyak percobaan. Coba lagi nanti."));
        return;
      }
      // Muat penuh: router masih ingat pengalihan dan data dari sebelum masuk.
      window.location.replace(nextPath);
    } catch {
      setError(t("Tidak bisa terhubung ke server. Coba lagi."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={t("Masuk lagi, yuk")}
      footer={
        <>
          {t("Belum punya akun?")}{" "}
          <Link href={`/register?next=${encodeURIComponent(nextPath)}`} className="eh-link inline-flex min-h-11 items-center">
            {t("Daftar")}
          </Link>
        </>
      }
      below={
        <Link href="/learn/start" className="eh-link flex min-h-11 items-center justify-center text-[19px]">
          {t("Coba dulu tanpa akun")}
        </Link>
      }
    >
      {googleError ? <AlertBanner title={t(googleError.title)}>{t(googleError.text)}</AlertBanner> : null}
      <GoogleSignIn label={t("Lanjut dengan Google")} nextPath={nextPath} ready={googleReady} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <AuthField id="email" label={t("Email")} type="email" autoComplete="email" placeholder="nama@contoh.id" value={email} onValue={setEmail} />
        <PasswordField id="password" label={t("Kata sandi")} autoComplete="current-password" value={password} onValue={setPassword} />
        {error ? <AlertBanner>{error}</AlertBanner> : null}
        <button type="submit" disabled={loading} className="eh-btn eh-btn-primary eh-btn-lg w-full">
          {loading ? t("Sebentar") : t("Masuk")}
        </button>
      </form>
    </AuthShell>
  );
}
