"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LearnerProfileDTO } from "@/types/eduhub";
import { api, failureMessage } from "./api";
import { Logo } from "./Logo";
import { useViewer } from "./Viewer";
import { AlertBanner } from "./ui";
import { useT } from "@/components/i18n/LocaleProvider";
import { PaperPage } from "@/components/kertas/PaperPage";
import { Diorama, Prop } from "@/components/kertas/parts";
import type { SpriteName } from "@/components/kertas/sprites";
import { msg } from "@/lib/i18n/translate";

const LEVELS: { id: "SD" | "SMP" | "SMA"; range: string; grades: number[]; isle: SpriteName; art: SpriteName; artSize: number }[] = [
  { id: "SD", range: msg("Kelas 1 sampai 6"), grades: [1, 2, 3, 4, 5, 6], isle: "pulauH", art: "rumah", artSize: 34 },
  { id: "SMP", range: msg("Kelas 7 sampai 9"), grades: [7, 8, 9], isle: "pulauK", art: "sekolah", artSize: 50 },
  { id: "SMA", range: msg("Kelas 10 sampai 12"), grades: [10, 11, 12], isle: "pulauT", art: "candi2", artSize: 30 },
];

export function GradePicker({
  initialLevel,
  initialGrade,
  nextPath,
}: {
  initialLevel: LearnerProfileDTO["educationLevel"];
  initialGrade: number | null;
  nextPath: string;
}) {
  const t = useT();
  const router = useRouter();
  const viewer = useViewer();
  const [level, setLevel] = useState<(typeof LEVELS)[number]["id"]>(initialLevel ?? "SD");
  const [grade, setGrade] = useState<number | null>(initialGrade);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const grades = LEVELS.find((item) => item.id === level)?.grades ?? [];

  async function save() {
    setSaving(true);
    setError("");
    try {
      await api("/me/profile", { method: "PATCH", body: { educationLevel: level, grade } });
      // Router masih ingat pengalihan dari sebelum ada sesi coba, jadi yang baru mulai dimuat penuh.
      if (viewer === "none") return window.location.replace(nextPath);
      router.replace(nextPath);
      router.refresh();
    } catch (failure) {
      setError(failureMessage(failure));
      setSaving(false);
    }
  }

  return (
    <PaperPage papers={["#2F6BFF", "#3D97FF", "#45BBFF"]} phase={1.9} className="gap-5 md:gap-7">
      <div className="flex items-center justify-between gap-4">
        <Link href="/" aria-label={t("EduHub, beranda")} className="k-logo rounded-full bg-white py-[9px] pl-3 pr-4">
          <Logo size={26} />
        </Link>
        {viewer === "none" ? (
          <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="eh-btn eh-btn-white eh-btn-sm">
            {t("Masuk")}
          </Link>
        ) : initialGrade ? (
          <Link href={nextPath} className="eh-btn eh-btn-white eh-btn-sm">
            {t("Batal")}
          </Link>
        ) : null}
      </div>
      <main className="flex flex-1 flex-col items-center gap-5 md:gap-7">
        <div className="text-center">
          <h1 className="eh-title text-[44px] !leading-none md:text-[clamp(56px,5.7vw,82px)]">{t("Kamu kelas berapa?")}</h1>
          <p className="mt-2 text-lg font-extrabold md:text-[22px]">{t("Biar materinya pas. Bisa diganti kapan aja.")}</p>
        </div>
        <div role="group" aria-label={t("Jenjang")} className="mt-2.5 flex justify-center gap-3 md:gap-[clamp(14px,3.2vw,46px)]">
          {LEVELS.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className="k-level w-[106px] md:w-[min(320px,26vw)]"
              aria-pressed={item.id === level}
              onClick={() => {
                setLevel(item.id);
                if (item.id !== level) setGrade(null);
              }}
            >
              <Diorama width="100%" ratio="1 / .9">
                <Prop name={item.isle} size={100} x={50} bottom={0} z={-20} />
                <Prop name={item.art} size={item.artSize} x={50} bottom={40} z={30} delay={index * 120} />
              </Diorama>
              <span className="k-card relative mx-auto -mt-[21px] block !rounded-[18px] px-1.5 pb-2.5 pt-2 md:-mt-[min(64px,5.2vw)] md:!rounded-[26px] md:px-[26px] md:pb-4 md:pt-3.5">
                <strong className="eh-title block text-[27px] !leading-none md:text-[42px]">{item.id}</strong>
                <span className="block text-[15px] font-extrabold leading-tight md:text-[17px]">{t(item.range)}</span>
              </span>
            </button>
          ))}
        </div>
        <div role="group" aria-label={t("Kelas")} className="mt-3.5 flex justify-center gap-1.5 md:gap-5">
          {grades.map((item) => (
            <button key={item} type="button" className="k-grade" aria-label={t("Kelas {item}", { item })} aria-pressed={item === grade} onClick={() => setGrade(item)}>
              {item}
            </button>
          ))}
        </div>
        <div className="mt-1.5 flex w-full max-w-[440px] flex-col items-center gap-3">
          {error ? <AlertBanner>{error}</AlertBanner> : null}
          <button type="button" disabled={grade === null || saving} onClick={save} className="eh-btn eh-btn-primary eh-btn-lg w-full !min-h-[66px] md:w-auto">
            {saving ? (viewer === "none" ? t("Menyiapkan") : t("Menyimpan")) : grade === null ? t("Pilih kelasmu dulu") : t("Lanjut ke kelas {grade}", { grade })}
          </button>
          {viewer === "none" ? <p className="text-center font-black">{t("Langsung coba, nggak perlu akun.")}</p> : null}
        </div>
      </main>
    </PaperPage>
  );
}
