"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { forgetSeenData } from "@/components/eduhub/api";
import { FormError } from "@/components/eduhub/ui";
import { AuthField, PasswordField } from "./AuthFields";
import { AuthShell } from "./AuthShell";
import { GoogleSignIn } from "./GoogleSignIn";
import { useT } from "@/components/i18n/LocaleProvider";

export function RegisterForm({ googleReady }: { googleReady: boolean }) {
  const t = useT();
  const router = useRouter();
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
      router.replace(login?.error ? "/login" : "/learn");
      router.refresh();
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
          <Link href="/login" className="eh-link inline-flex min-h-11 items-center">
            {t("Masuk")}
          </Link>
        </>
      }
    >
      <GoogleSignIn label={t("Daftar dengan Google")} nextPath="/learn" ready={googleReady} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <AuthField id="name" label={t("Nama")} type="text" autoComplete="name" maxLength={100} placeholder={t("Contoh: Alya Putri")} value={name} onValue={setName} />
        <AuthField id="email" label={t("Email")} type="email" autoComplete="email" placeholder="nama@contoh.id" value={email} onValue={setEmail} />
        <PasswordField id="password" label={t("Kata sandi")} autoComplete="new-password" minLength={6} maxLength={72} note={t("Minimal 6 karakter")} value={password} onValue={setPassword} />
        <FormError>{error}</FormError>
        <button type="submit" disabled={loading} className="eh-btn eh-btn-primary eh-btn-lg w-full">
          {loading ? t("Sebentar") : t("Daftar")}
        </button>
      </form>
    </AuthShell>
  );
}
