"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import type { ClassroomSummaryDTO, TeacherAdventureDTO } from "@/types/eduhub";
import { api, failureMessage, newRequestId, useApi } from "../api";
import { ConfirmDialog } from "../ConfirmDialog";
import { Board, Isle, THEME_ART, THEME_ISLE } from "@/components/kertas/kit";
import { Cut } from "@/components/kertas/parts";
import { FormError, Loaded } from "../ui";
import { StudioRowsSkeleton, StudioSkeleton } from "../PanelLoading";
import { ClassCode } from "./ClassCode";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";

const STATE_LABEL = {
  DRAFT: msg("Draf"),
  READY: msg("Menunggu ditinjau"),
  ACTIVE: msg("Dipakai sendiri"),
  PUBLISHED: msg("Sudah dibagikan"),
  ARCHIVED: msg("Diarsipkan"),
} as const;

function CreateClass({ onCreated }: { onCreated: () => void }) {
  const t = useT();
  const [name, setName] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (name.trim().length < 2) return setError(t("Tulis nama kelasnya dulu."));
    setBusy(true);
    setError("");
    try {
      const created = await api<{ id: string; code: string }>("/classes", {
        method: "POST",
        body: { name: name.trim(), requestId: newRequestId() },
      });
      setCode(created.code);
      setName("");
      onCreated();
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Board tone="#FFD23F" className="flex flex-col gap-4">
      <form onSubmit={create} className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-[1_1_240px]">
          <span className="mb-2 block font-black">{t("Kelas baru")}</span>
          <input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} placeholder={t("Contoh: IPA 5A")} className="eh-field" />
        </label>
        <button type="submit" disabled={busy} className="eh-btn eh-btn-ink max-sm:w-full">
          {busy ? t("Membuat") : t("Buat kelas")}
        </button>
      </form>
      <FormError>{error}</FormError>
      {code ? <ClassCode code={code} /> : null}
    </Board>
  );
}

function AdventureRow({ item, onDeleted }: { item: TeacherAdventureDTO; onDeleted: () => void }) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function remove() {
    setBusy(true);
    try {
      await api(`/adventures/${item.adventureId}`, { method: "DELETE" });
      onDeleted();
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t-[3px] border-[#EFE8D6] py-4 first:border-0 first:pt-0 last:pb-0">
      <div className="w-[100px] flex-none">
        <Isle isle={THEME_ISLE[item.theme] ?? "pulauH"} art={THEME_ART[item.theme] ?? "pohon1"} />
      </div>
      <div className="min-w-0 flex-[1_1_170px] md:flex-[1_1_240px]">
        <h3 className="eh-title break-words text-[24px]">{item.title}</h3>
        <p className="text-base">
          {t("{topicCount} pos. {value}", { topicCount: item.topicCount, value: t(STATE_LABEL[item.state]) })}
        </p>
        <FormError>{error}</FormError>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => setConfirming(true)} className="min-h-11 cursor-pointer font-black text-[#B3213F] underline underline-offset-4">
          {t("Hapus")}
        </button>
        <Link
          href={`/teacher/adventures/${item.adventureId}/review`}
          aria-label={`${item.state === "READY" ? t("Tinjau") : t("Buka")} ${item.title}`}
          className={item.state === "READY" ? "eh-btn eh-btn-primary eh-btn-sm" : "eh-btn eh-btn-white eh-btn-sm"}
        >
          {item.state === "READY" ? t("Tinjau") : t("Buka")}
        </Link>
      </div>
      {confirming ? (
        <ConfirmDialog title={t("Hapus petualangan ini?")} confirmLabel={t("Hapus")} busy={busy} onClose={() => setConfirming(false)} onConfirm={() => void remove()}>
          {t("{title} akan hilang dari studiomu dan tidak bisa dikembalikan.", { title: item.title })}
        </ConfirmDialog>
      ) : null}
    </li>
  );
}

export function TeacherHome() {
  const t = useT();
  // Di HP kelas dan petualangan jadi dua tab. Di layar lebar keduanya tampil sekaligus.
  const tab = useSearchParams().get("tab") === "petualangan" ? "petualangan" : "kelas";
  const classes = useApi<ClassroomSummaryDTO[]>("/classes");
  const adventures = useApi<TeacherAdventureDTO[]>("/adventures");
  return (
    <>
      <div className="flex items-center gap-[22px] max-md:sr-only">
        <Cut name="sekolah" width={200} />
        <div>
          <h1 className="eh-title text-[clamp(44px,5vw,68px)] !leading-none">{t("Studio guru")}</h1>
          <p className="mt-1.5 text-lg font-extrabold">{t("Kelas, tugas, dan petualangan yang kamu siapkan.")}</p>
        </div>
      </div>
      <section aria-labelledby="kelas-guru" className={cn("flex flex-col gap-5", tab !== "kelas" && "max-md:hidden")}>
        <h2 id="kelas-guru" className="eh-title text-[36px] max-md:sr-only">
          {t("Kelas")}
        </h2>
        <Loaded state={classes} loading={t("Memuat kelas")} skeleton={<StudioSkeleton />}>
          {(all) => {
            const owned = all.filter((item) => item.role === "owner");
            return owned.length ? (
              <ul className="grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
                {owned.map((item, index) => (
                  <li key={item.id}>
                    <Link href={`/teacher/classes/${item.id}`} data-board="1" className="k-card eh-up flex h-full items-center gap-4 px-6 py-5">
                      <Cut name={index % 2 ? "sekolah" : "rumah"} width={index % 2 ? 88 : 64} />
                      <span className="min-w-0 flex-1">
                        <span className="eh-title block break-words text-[27px]">{item.name}</span>
                        <span className="block">{t("{value} murid, {publicationCount} tugas", { value: item.memberCount ?? 0, publicationCount: item.publicationCount })}</span>
                        {item.unreadMessages ? <span className="k-tag mt-1.5 !bg-[#FFD23F]">{t("{unreadMessages} pesan chat baru", { unreadMessages: item.unreadMessages })}</span> : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Board><p className="text-lg font-extrabold">{t("Belum ada kelas. Buat satu, lalu bagikan kodenya ke murid.")}</p></Board>
            );
          }}
        </Loaded>
        <CreateClass onCreated={classes.reload} />
      </section>
      <section aria-labelledby="petualangan-guru" className={cn("flex flex-col gap-4 md:mt-3 max-md:pb-16", tab !== "petualangan" && "max-md:hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="petualangan-guru" className="eh-title text-[36px] max-md:sr-only">
            {t("Petualangan")}
          </h2>
          <Link href="/learn/new?untuk=guru" className="eh-fab eh-btn eh-btn-primary">
            <Plus aria-hidden="true" className="h-6 w-6" strokeWidth={3.4} />
            {t("Buat petualangan")}
          </Link>
        </div>
        <Loaded state={adventures} loading={t("Memuat petualangan")} skeleton={<Board><StudioRowsSkeleton /></Board>}>
          {(list) =>
            list.length ? (
              <Board data-watch="1">
              <ul>
                {list.map((item) => (
                  <AdventureRow key={item.adventureId} item={item} onDeleted={adventures.reload} />
                ))}
              </ul>
              </Board>
            ) : (
              <Board><p className="text-lg font-extrabold">{t("Belum ada. AI menyiapkan draf dari materi atau topikmu, lalu kamu tinjau sebelum murid bisa melihatnya.")}</p></Board>
            )
          }
        </Loaded>
      </section>
    </>
  );
}
