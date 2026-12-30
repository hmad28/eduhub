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

export function RegisterForm({ googleReady, nextPath = "/learn" }: { googleReady: boolean; nextPath?: string }) {
  const t = useT();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(body.error || t("Pendaftaran gagal. Coba lagi."));
        return;
      }
      forgetSeenData();
      const login = await signIn("credentials", { email, password, redirect: false });
      // Muat penuh: router masih ingat pengalihan dan data dari sebelum masuk.
      window.location.replace(login?.error ? "/login" : nextPath);
    } catch {
      setError(t("Tidak bisa terhubung ke server. Coba lagi."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={t("Bikin akun")}
      footer={
        <>
          {t("Sudah punya akun?")}{" "}
          <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="eh-link inline-flex min-h-11 items-center">
            {t("Masuk")}
          </Link>
        </>
      }
      below={
        <Link href="/learn/start" className="eh-link flex min-h-11 items-center justify-center text-[19px]">
          {t("Coba dulu tanpa akun")}
        </Link>
      }
    >
      <GoogleSignIn label={t("Daftar dengan Google")} nextPath={nextPath} ready={googleReady} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <AuthField id="name" label={t("Nama")} type="text" autoComplete="name" maxLength={100} placeholder={t("Contoh: Alya Putri")} value={name} onValue={setName} />
        <AuthField id="email" label={t("Email")} type="email" autoComplete="email" placeholder="nama@contoh.id" value={email} onValue={setEmail} />
        <PasswordField id="password" label={t("Kata sandi")} autoComplete="new-password" minLength={6} maxLength={72} note={t("Minimal 6 karakter")} value={password} onValue={setPassword} />
        {error ? <AlertBanner>{error}</AlertBanner> : null}
        <button type="submit" disabled={loading} className="eh-btn eh-btn-primary eh-btn-lg w-full">
          {loading ? t("Sebentar") : t("Daftar")}
        </button>
      </form>
    </AuthShell>
  );
}
