"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { FormError } from "@/components/eduhub/ui";
import { AuthField, PasswordField } from "./AuthFields";
import { AuthShell } from "./AuthShell";
import { GoogleSignIn } from "./GoogleSignIn";

export function RegisterForm({ googleReady }: { googleReady: boolean }) {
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
        setError(body.error || "Pendaftaran gagal. Coba lagi.");
        return;
      }
      const login = await signIn("credentials", { email, password, redirect: false });
      router.replace(login?.error ? "/login" : "/learn");
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Bikin akun"
      footer={
        <>
          Sudah punya akun?{" "}
          <Link href="/login" className="eh-link inline-flex min-h-11 items-center">
            Masuk
          </Link>
        </>
      }
    >
      <GoogleSignIn label="Daftar dengan Google" nextPath="/learn" ready={googleReady} />
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <AuthField id="name" label="Nama" type="text" autoComplete="name" maxLength={100} placeholder="Contoh: Alya Putri" value={name} onValue={setName} />
        <AuthField id="email" label="Email" type="email" autoComplete="email" placeholder="nama@contoh.id" value={email} onValue={setEmail} />
        <PasswordField id="password" label="Kata sandi" autoComplete="new-password" minLength={6} maxLength={72} note="Minimal 6 karakter" value={password} onValue={setPassword} />
        <FormError>{error}</FormError>
        <button type="submit" disabled={loading} className="eh-btn eh-btn-primary eh-btn-lg w-full">
          {loading ? "Sebentar" : "Daftar"}
        </button>
      </form>
    </AuthShell>
  );
}
