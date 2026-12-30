"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useT } from "@/components/i18n/LocaleProvider";
import type { Translate } from "@/lib/i18n/translate";
import type { GuestSummaryDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, forgetSeenData } from "./api";
import { Board, PAGE } from "@/components/kertas/kit";
import { Cut } from "@/components/kertas/parts";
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
    <section data-board="1" className={cn("k-card flex flex-wrap items-center gap-x-6 gap-y-3.5 !bg-[#FFD23F] px-6 py-5 text-left", className)}>
      <Cut name="peti" width={104} />
      <div className="min-w-0 flex-[1_1_200px]">
        <h2 className="eh-title text-[26px]">{title ?? t("Kamu lagi coba tanpa akun")}</h2>
        <p className="mt-0.5 text-lg leading-snug">{children ?? t("Progresmu cuma bertahan 7 hari di browser ini. Masuk biar tersimpan.")}</p>
      </div>
      <SaveLink next={next} className="eh-btn eh-btn-ink max-md:w-full">
        {t("Masuk dan simpan")}
      </SaveLink>
    </section>
  );
}

/** Isi halaman yang memang butuh akun. */
export function GuestGate({ mood = "look", title, next, children }: { mood?: FoxMood; title: string; next: string; children: ReactNode }) {
  const t = useT();
  return (
    <div className="grid eh-panel place-items-center px-[18px] py-8">
      <Board className="w-full max-w-[600px]">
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
      </Board>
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
        <p className="text-center text-[#4B3F6B]">{t("{contents} sudah masuk ke akunmu.", { contents })}</p>
        <button type="button" onClick={reload} className="eh-btn eh-btn-primary mt-5 w-full">
          {t("Lanjut belajar")}
        </button>
      </Sheet>
    );
  }
  return (
    <Sheet mood="look" title={t("Simpan progres yang tadi?")} onClose={() => setState("closed")}>
      <p className="text-center text-[#4B3F6B]">{t("Di browser ini ada {contents} dari waktu belum masuk. Kalau itu punyamu, simpan ke akun ini.", { contents })}</p>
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
    <div className={PAGE}>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="eh-title text-[clamp(40px,5vw,72px)] !leading-none">{t("Kamu belum punya akun")}</h1>
          <p className="mt-2.5 max-w-[34em] text-lg font-extrabold leading-snug">{t("Semua yang kamu kerjakan cuma bertahan 7 hari di browser ini. Masuk sekali, langsung tersimpan.")}</p>
        </div>
        <div className="w-[104px] flex-none md:w-[170px]">
          <Fox mood="write" />
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-3 md:gap-[18px]">
        {facts.map((fact) => (
          <div key={fact.label} data-board="1" className="k-card flex min-w-0 flex-col-reverse items-center justify-end px-2 py-4 text-center">
            <dt className="font-black leading-tight">{fact.label}</dt>
            <dd className="eh-title text-[clamp(34px,4vw,54px)] !leading-none">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <SaveLink next="/settings" className="eh-btn eh-btn-gold eh-btn-lg self-start max-md:w-full">
        {t("Masuk dan simpan")}
      </SaveLink>
      {children}
      <button type="button" onClick={() => setAsking(true)} className="min-h-11 cursor-pointer self-center font-black underline underline-offset-4">
        {t("Hapus progres coba")}
      </button>
      {asking ? (
        <Sheet mood="thinking" title={t("Hapus progres coba?")} onClose={() => setAsking(false)}>
          <p className="text-center text-[#4B3F6B]">{t("Petualangan, nilai ujian, dan XP dari sesi ini hilang dan nggak bisa dikembalikan.")}</p>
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
