"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { FormError } from "@/components/eduhub/ui";
import { AuthField, PasswordField } from "./AuthFields";
import { AuthShell } from "./AuthShell";
import { GoogleSignIn } from "./GoogleSignIn";

const URL_ERRORS: Record<string, string> = {
  OAuthAccountNotLinked: "Email ini terdaftar dengan kata sandi. Masuk pakai email dan kata sandinya.",
  AccessDenied: "Akses ditolak.",
};

export function LoginForm({
  urlError,
  nextPath = "/learn",
  googleReady,
}: {
  urlError?: string;
  nextPath?: string;
  googleReady: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(urlError ? (URL_ERRORS[urlError] ?? "Gagal masuk. Coba lagi.") : "");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await signIn("credentials", { email, password, redirect: false });
      if (result?.error) {
        setError("Email atau kata sandinya belum cocok, atau terlalu banyak percobaan. Coba lagi nanti.");
        return;
      }
      router.replace(nextPath);
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Masuk lagi, yuk"
      footer={
        <>
          Belum punya akun?{" "}
          <Link href="/register" className="eh-link inline-flex min-h-11 items-center">
            Daftar
          </Link>
        </>
      }
    >
      <GoogleSignIn label="Lanjut dengan Google" nextPath={nextPath} ready={googleReady} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <AuthField id="email" label="Email" type="email" autoComplete="email" placeholder="nama@contoh.id" value={email} onValue={setEmail} />
        <PasswordField id="password" label="Kata sandi" autoComplete="current-password" value={password} onValue={setPassword} />
        <FormError>{error}</FormError>
        <button type="submit" disabled={loading} className="eh-btn eh-btn-primary eh-btn-lg w-full">
          {loading ? "Sebentar" : "Masuk"}
        </button>
      </form>
    </AuthShell>
  );
}
