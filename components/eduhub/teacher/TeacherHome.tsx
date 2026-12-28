"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import type { ClassroomSummaryDTO, TeacherAdventureDTO } from "@/types/eduhub";
import { api, failureMessage, newRequestId, useApi } from "../api";
import { ConfirmDialog } from "../ConfirmDialog";
import { Art, FormError, Loaded } from "../ui";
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
    <div className="flex flex-col gap-4">
      <form onSubmit={create} className="flex flex-wrap items-end gap-3">
        <label className="min-w-0 flex-[1_1_240px]">
          <span className="mb-1.5 block font-extrabold">{t("Kelas baru")}</span>
          <input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} placeholder={t("Contoh: IPA 5A")} className="eh-field" />
        </label>
        <button type="submit" disabled={busy} className="eh-btn eh-btn-white max-sm:w-full">
          {busy ? t("Membuat") : t("Buat kelas")}
        </button>
      </form>
      <FormError>{error}</FormError>
      {code ? <ClassCode code={code} /> : null}
    </div>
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
    <li className="eh-wiggle flex flex-wrap items-center gap-x-5 gap-y-3 border-b-2 border-[#ECEDF5] py-4">
      <div className="w-[84px] flex-none">
        <Art src={`islands/map-${item.theme}`} />
      </div>
      <div className="min-w-0 flex-[1_1_170px] md:flex-[1_1_240px]">
        <h3 className="eh-title text-[22px]">{item.title}</h3>
        <p className="text-base text-[#4A4C66]">
          {t("{topicCount} pos. {value}", { topicCount: item.topicCount, value: t(STATE_LABEL[item.state]) })}
        </p>
        <FormError>{error}</FormError>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => setConfirming(true)} className="min-h-11 cursor-pointer font-extrabold text-[#96203A] underline underline-offset-4">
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
      <h1 className="eh-title text-[clamp(34px,4.4vw,48px)] max-md:sr-only">{t("Studio guru")}</h1>
      <section aria-labelledby="kelas-guru" className={cn("flex flex-col gap-5", tab !== "kelas" && "max-md:hidden")}>
        <h2 id="kelas-guru" className="eh-title text-[30px] max-md:sr-only">
          {t("Kelas")}
        </h2>
        <Loaded state={classes} loading={t("Memuat kelas")} skeleton={<StudioSkeleton />}>
          {(all) => {
            const owned = all.filter((item) => item.role === "owner");
            return owned.length ? (
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {owned.map((item) => (
                  <li key={item.id}>
                    <Link href={`/teacher/classes/${item.id}`} className="eh-up block h-full rounded-3xl border-[2.5px] border-[#DADBEA] px-6 py-5 hover:border-[#24243A]">
                      <span className="eh-title block break-words text-[25px]">{item.name}</span>
                      <span className="block text-[#4A4C66]">
                        {t("{value} murid, {publicationCount} tugas", { value: item.memberCount ?? 0, publicationCount: item.publicationCount })}
                      </span>
                      {item.unreadMessages ? (
                        <span className="block font-extrabold text-[#96203A]">{t("{unreadMessages} pesan chat baru", { unreadMessages: item.unreadMessages })}</span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[#4A4C66]">{t("Belum ada kelas. Buat satu, lalu bagikan kodenya ke murid.")}</p>
            );
          }}
        </Loaded>
        <CreateClass onCreated={classes.reload} />
      </section>
      <section aria-labelledby="petualangan-guru" className={cn("flex flex-col gap-3 max-md:pb-16", tab !== "petualangan" && "max-md:hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="petualangan-guru" className="eh-title text-[30px] max-md:sr-only">
            {t("Petualangan")}
          </h2>
          <Link href="/learn/new?untuk=guru" className="eh-fab eh-btn eh-btn-primary">
            <Plus aria-hidden="true" className="h-6 w-6" strokeWidth={3.4} />
            {t("Buat petualangan")}
          </Link>
        </div>
        <Loaded state={adventures} loading={t("Memuat petualangan")} skeleton={<StudioRowsSkeleton />}>
          {(list) =>
            list.length ? (
              <ul>
                {list.map((item) => (
                  <AdventureRow key={item.adventureId} item={item} onDeleted={adventures.reload} />
                ))}
              </ul>
            ) : (
              <p className="text-[#4A4C66]">{t("Belum ada. AI menyiapkan draf dari materi atau topikmu, lalu kamu tinjau sebelum murid bisa melihatnya.")}</p>
            )
          }
        </Loaded>
      </section>
    </>
  );
}
