"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Save } from "lucide-react";
import { useT } from "@/components/i18n/LocaleProvider";
import type { Translate } from "@/lib/i18n/translate";
import type { GuestSummaryDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, forgetSeenData } from "./api";
import { Sheet } from "./Sheet";
import { Fox, FormError, StateMessage, type FoxMood } from "./ui";

/** Tanda di tab ini bahwa orangnya masuk karena menekan tombol simpan, jadi tidak perlu ditanya lagi. */
const SAVE_FLAG = "eduhub.simpan";

function readFlag(): boolean {
  try {
    return sessionStorage.getItem(SAVE_FLAG) === "1";
  } catch {
    return false;
  }
}

function setFlag(on: boolean): void {
  try {
    if (on) sessionStorage.setItem(SAVE_FLAG, "1");
    else sessionStorage.removeItem(SAVE_FLAG);
  } catch {
    // Tanpa penyimpanan, orangnya cuma perlu menjawab satu pertanyaan setelah masuk.
  }
}

/** Ke halaman masuk, lalu balik lagi ke `next` dengan progres yang sudah dipindah. */
export function SaveLink({ next = "/learn", className, children }: { next?: string; className?: string; children: ReactNode }) {
  return (
    <Link href={`/login?next=${encodeURIComponent(next)}`} onClick={() => setFlag(true)} className={className}>
      {children}
    </Link>
  );
}

/** Pengingat simpan. Dipakai di beranda dan setelah latihan atau ujian selesai. */
export function SaveCard({ title, next, className, children }: { title?: string; next?: string; className?: string; children?: ReactNode }) {
  const t = useT();
  return (
    <section className={cn("flex flex-wrap items-center gap-x-5 gap-y-3.5 rounded-[24px] border-[2.5px] border-[#24243A] bg-white px-5 py-4 text-left text-[#24243A]", className)}>
      <span aria-hidden="true" className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-[#E6DEFF] text-[#4830A9]">
        <Save className="h-6 w-6" strokeWidth={2.6} />
      </span>
      <div className="min-w-0 flex-[1_1_200px]">
        <h2 className="eh-title text-[21px]">{title ?? t("Kamu lagi coba tanpa akun")}</h2>
        <p className="text-base text-[#4A4C66]">{children ?? t("Progresmu cuma bertahan 7 hari di browser ini. Masuk biar tersimpan.")}</p>
      </div>
      <SaveLink next={next} className="eh-btn eh-btn-primary eh-btn-sm max-md:w-full">
        {t("Masuk dan simpan")}
      </SaveLink>
    </section>
  );
}

/** Isi halaman yang memang butuh akun. */
export function GuestGate({ mood = "look", title, next, children }: { mood?: FoxMood; title: string; next: string; children: ReactNode }) {
  const t = useT();
  return (
    <div className="grid eh-panel place-items-center px-5 py-8">
      <StateMessage
        mood={mood}
        title={title}
        action={
          <>
            <SaveLink next={next} className="eh-btn eh-btn-primary">
              {t("Masuk atau daftar")}
            </SaveLink>
            <Link href="/learn" className="eh-btn eh-btn-white">
              {t("Lanjut coba dulu")}
            </Link>
          </>
        }
      >
        {children}
      </StateMessage>
    </div>
  );
}

function contentsOf(t: Translate, { adventures, exams, xp }: GuestSummaryDTO): string {
  return [
    adventures ? t("{count} petualangan", { count: adventures }) : "",
    exams ? t("{count} ujian", { count: exams }) : "",
    xp ? t("{totalXp} XP", { totalXp: xp }) : "",
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * Muncul sekali setelah masuk bila browser ini masih punya progres tamu. Selalu bertanya kecuali orangnya
 * masuk lewat tombol simpan, karena komputer sekolah dipakai bergantian.
 */
export function ClaimGuest({ summary }: { summary: GuestSummaryDTO }) {
  const t = useT();
  const [state, setState] = useState<"ask" | "busy" | "saved" | "closed">("ask");
  const [error, setError] = useState("");
  const started = useRef(false);
  const contents = contentsOf(t, summary);

  async function run(action: "claim" | "discard") {
    setState("busy");
    setError("");
    try {
      const claimed = action === "claim" && (await api<{ claimed: boolean }>("/guest/claim", { method: "POST" })).claimed;
      if (action === "discard") await api("/guest", { method: "DELETE" });
      setFlag(false);
      forgetSeenData();
      setState(claimed && contents ? "saved" : "closed");
      // Tanpa isi pun kelas yang dipilih tadi ikut pindah, jadi halamannya perlu dimuat ulang.
      if (claimed && !contents) reload();
    } catch (failure) {
      setError(failureMessage(failure));
      setState("ask");
    }
  }

  // Muat ulang penuh: data di layar berasal dari sebelum progresnya digabung.
  function reload() {
    if (window.location.pathname === "/learn/start") window.location.replace("/learn");
    else window.location.reload();
  }

  const auto = useRef(run);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (readFlag() || !contents) void auto.current("claim");
  }, [contents]);

  if (state === "closed" || !contents) return null;
  if (state === "saved") {
    return (
      <Sheet mood="celebrate" title={t("Progresmu sudah tersimpan")} onClose={reload}>
        <p className="text-center text-[#4A4C66]">{t("{contents} sudah masuk ke akunmu.", { contents })}</p>
        <button type="button" onClick={reload} className="eh-btn eh-btn-primary mt-5 w-full">
          {t("Lanjut belajar")}
        </button>
      </Sheet>
    );
  }
  return (
    <Sheet mood="look" title={t("Simpan progres yang tadi?")} onClose={() => setState("closed")}>
      <p className="text-center text-[#4A4C66]">{t("Di browser ini ada {contents} dari waktu belum masuk. Kalau itu punyamu, simpan ke akun ini.", { contents })}</p>
      <FormError>{error}</FormError>
      <div className="mt-5 flex flex-col gap-3">
        <button type="button" disabled={state === "busy"} onClick={() => void run("claim")} className="eh-btn eh-btn-primary w-full">
          {state === "busy" ? t("Menyimpan") : t("Simpan ke akunku")}
        </button>
        <button type="button" disabled={state === "busy"} onClick={() => void run("discard")} className="eh-btn eh-btn-white w-full">
          {t("Bukan punyaku, hapus")}
        </button>
      </div>
    </Sheet>
  );
}

/** Profil tamu: isi sesi coba, cara menyimpannya, dan cara menghapusnya. */
export function GuestProfile({ summary, children }: { summary: GuestSummaryDTO; children?: ReactNode }) {
  const t = useT();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const facts = [
    { label: t("petualangan"), value: summary.adventures },
    { label: t("ujian selesai"), value: summary.exams },
    { label: t("XP"), value: summary.xp },
  ];
  async function discard() {
    setBusy(true);
    setError("");
    try {
      await api("/guest", { method: "DELETE" });
      forgetSeenData();
      window.location.replace("/");
    } catch (failure) {
      setError(failureMessage(failure));
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto flex max-w-[620px] flex-col gap-6 px-5 pb-10 pt-6 md:pt-10">
      <h1 className="eh-title text-[clamp(34px,4.4vw,48px)] max-md:sr-only">{t("Profil")}</h1>
      <section className="flex flex-col items-center gap-4 rounded-[28px] bg-[#EEE9FF] px-6 py-7 text-center">
        <div className="w-[116px]">
          <Fox mood="write" />
        </div>
        <div>
          <h2 className="eh-title text-[28px]">{t("Kamu belum punya akun")}</h2>
          <p className="mt-1 text-[#3A3B57]">{t("Semua yang kamu kerjakan cuma bertahan 7 hari di browser ini. Masuk sekali, langsung tersimpan.")}</p>
        </div>
        <dl className="flex w-full divide-x-[2.5px] divide-[#ECEDF5] rounded-3xl border-[2.5px] border-[#24243A] bg-white">
          {facts.map((fact) => (
            <div key={fact.label} className="flex min-w-0 flex-1 flex-col-reverse justify-end px-1 py-3.5">
              <dt className="text-[15px] leading-tight text-[#4A4C66]">{fact.label}</dt>
              <dd className="eh-title text-[30px] !leading-none">{fact.value}</dd>
            </div>
          ))}
        </dl>
        <SaveLink next="/settings" className="eh-btn eh-btn-primary w-full">
          {t("Masuk dan simpan")}
        </SaveLink>
      </section>
      {children}
      <button type="button" onClick={() => setAsking(true)} className="min-h-11 cursor-pointer self-center font-extrabold text-[#96203A] underline underline-offset-4">
        {t("Hapus progres coba")}
      </button>
      {asking ? (
        <Sheet mood="thinking" title={t("Hapus progres coba?")} onClose={() => setAsking(false)}>
          <p className="text-center text-[#4A4C66]">{t("Petualangan, nilai ujian, dan XP dari sesi ini hilang dan nggak bisa dikembalikan.")}</p>
          <FormError>{error}</FormError>
          <div className="mt-5 flex flex-col gap-3">
            <button type="button" disabled={busy} onClick={() => void discard()} className="eh-btn eh-btn-danger w-full">
              {busy ? t("Menghapus") : t("Hapus")}
            </button>
            <button type="button" disabled={busy} onClick={() => setAsking(false)} className="eh-btn eh-btn-white w-full">
              {t("Batal")}
            </button>
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
