"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2, X } from "lucide-react";
import type { LearningContextSummaryDTO, MaterialListItem, TeacherAdventureDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { activateAdventure, api, failureMessage, useApi } from "./api";
import { ConfirmDialog } from "./ConfirmDialog";
import { Art, FormError, Loaded, Meter, StateMessage } from "./ui";

const COVERS = [
  ["#6FD39A", "#2B8F58"],
  ["#FF9DAD", "#B52E47"],
  ["#A998F5", "#4830A9"],
  ["#8FD2FA", "#0369A1"],
  ["#FFD98A", "#C98A12"],
] as const;

const extensionOf = (name: string) => (/\.(pdf|docx|pptx)$/i.exec(name)?.[1] ?? "file").toUpperCase();
const titleOf = (name: string) => name.replace(/\.(pdf|docx|pptx)$/i, "");
const dateOf = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

function Shelf() {
  return <span aria-hidden="true" className="eh-shelf" />;
}

function Bookshelf({ materials, onDeleted }: { materials: MaterialListItem[]; onDeleted: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const shown = materials.filter((item) => item.fileName.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = shown.find((item) => item.id === selectedId);

  async function remove(item: MaterialListItem) {
    setBusy(true);
    setError("");
    try {
      await api(`/materials/${item.id}`, { method: "DELETE" });
      setSelectedId(null);
      onDeleted(item.id);
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <>
      {materials.length > 3 ? (
        <label className="block max-w-[360px]">
          <span className="sr-only">Cari materi</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari judul"
            className="eh-field !min-h-[46px] !rounded-full"
          />
        </label>
      ) : null}
      {shown.length === 0 && query ? (
        <StateMessage
          title="Nggak ketemu"
          action={
            <button type="button" className="eh-btn eh-btn-white" onClick={() => setQuery("")}>
              Tampilkan semua
            </button>
          }
        >
          Coba kata lain, atau tampilkan semua materi.
        </StateMessage>
      ) : (
        <ul className="grid grid-cols-2 items-start gap-y-10 overflow-x-clip pt-3.5 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
          {shown.map((item, index) => {
            const [cover, spine] = COVERS[index % COVERS.length];
            const on = item.id === selectedId;
            return (
              <li key={item.id} className="relative">
                <Shelf />
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSelectedId(on ? null : item.id)}
                  className="eh-lift relative w-full cursor-pointer px-2 text-center"
                >
                  <span className="flex h-[208px] items-end justify-center">
                    <span
                      className={cn(
                        "eh-book relative flex h-[192px] w-[146px] flex-col items-center justify-center rounded-[7px_16px_16px_7px] border-[3px] border-[#24243A] pl-5",
                        on && "outline outline-4 outline-offset-[3px] outline-[#6346D9]"
                      )}
                      style={{ background: cover }}
                    >
                      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[18px] rounded-l-[3px] border-r-[3px] border-[#24243A]" style={{ background: spine }} />
                      <span className="rounded-full border-[2.5px] border-[#24243A] bg-white px-3 text-sm font-black">{extensionOf(item.fileName)}</span>
                    </span>
                  </span>
                  <span className="eh-title mt-9 line-clamp-2 break-words text-xl">{titleOf(item.fileName)}</span>
                  <span className="block text-[15px] text-[#4A4C66]">{dateOf(item.createdAt)}</span>
                </button>
              </li>
            );
          })}
          <li className="relative">
            <Shelf />
            <span aria-hidden="true" className="eh-shelf left-full w-[1200px]" />
            <Link href="/learn/new" className="eh-lift relative block px-2 text-center">
              <span className="flex h-[208px] items-end justify-center">
                <span className="eh-book grid h-[192px] w-[146px] place-items-center rounded-[7px_16px_16px_7px] border-[3px] border-dashed border-[#6346D9] bg-[#F4F1FF] text-[#4830A9]">
                  <Plus aria-hidden="true" className="h-14 w-14" strokeWidth={3} />
                </span>
              </span>
              <span className="eh-title mt-9 block text-xl">Buku berikutnya</span>
              <span className="block text-[15px] text-[#4A4C66]">PDF, Word, atau PowerPoint</span>
            </Link>
          </li>
        </ul>
      )}
      <FormError>{error}</FormError>
      {selected ? (
        <div
          role="region"
          aria-label="Materi terpilih"
          className="eh-pop sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 flex flex-col gap-4 rounded-[26px] border-[2.5px] border-[#24243A] bg-white p-5 shadow-[0_6px_0_#24243A] md:bottom-6 md:flex-row md:items-center"
        >
          <div className="min-w-0 flex-1">
            <h3 className="eh-title break-words text-[23px]">{titleOf(selected.fileName)}</h3>
            <p className="text-[#4A4C66]">
              {extensionOf(selected.fileName)}, {selected.charCount.toLocaleString("id-ID")} karakter terbaca.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={`Hapus ${selected.fileName}`}
              onClick={() => setConfirming(true)}
              className="grid h-[54px] w-[54px] flex-none cursor-pointer place-items-center rounded-[17px] border-[2.5px] border-[#DADBEA] text-[#96203A] hover:bg-[#FFE8EC]"
            >
              <Trash2 aria-hidden="true" className="h-6 w-6" />
            </button>
            <Link href={`/learn/new?materi=${selected.id}`} className="eh-btn eh-btn-primary flex-1">
              Bikin petualangan
            </Link>
            <button
              type="button"
              aria-label="Tutup"
              onClick={() => setSelectedId(null)}
              className="grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-xl text-[#4A4C66] max-md:hidden"
            >
              <X aria-hidden="true" className="h-6 w-6" />
            </button>
          </div>
        </div>
      ) : null}
      {confirming && selected ? (
        <ConfirmDialog
          title="Hapus materi ini?"
          confirmLabel="Hapus"
          busy={busy}
          onClose={() => setConfirming(false)}
          onConfirm={() => void remove(selected)}
        >
          {titleOf(selected.fileName)} akan hilang dari pustaka. Petualangan yang sudah jadi tetap ada.
        </ConfirmDialog>
      ) : null}
    </>
  );
}

/** Petualangan yang sudah jadi tapi belum pernah dibuka. */
function Unopened({ item }: { item: TeacherAdventureDTO }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function open() {
    setBusy(true);
    setError("");
    try {
      const { contextId } = await activateAdventure(item.adventureId, item.versionId, item.revisionNo);
      router.push(`/learn/adventures/${contextId}`);
    } catch (failure) {
      setError(failureMessage(failure));
      setBusy(false);
    }
  }
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-3xl bg-[#FFF1D8] p-4">
      <div className="w-[88px] flex-none">
        <Art src={`islands/map-${item.theme}`} />
      </div>
      <div className="min-w-0 flex-[1_1_180px]">
        <h3 className="eh-title text-[21px]">{item.title}</h3>
        <p className="text-[15px] text-[#3A3B57]">{item.topicCount} pos, belum pernah dibuka</p>
        <FormError>{error}</FormError>
      </div>
      <button type="button" disabled={busy} onClick={() => void open()} className="eh-btn eh-btn-gold eh-btn-sm">
        {busy ? "Membuka" : "Jelajahi"}
      </button>
    </li>
  );
}

function Adventures({ items }: { items: LearningContextSummaryDTO[] }) {
  if (items.length === 0) {
    return (
      <p className="rounded-3xl bg-[#F7F7FC] px-6 py-5 text-[#4A4C66]">
        Belum ada. Petualangan yang kamu bikin dari topik atau materi bakal muncul di sini.
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.contextId}>
          <Link
            href={`/learn/adventures/${item.contextId}`}
            className="eh-lift flex h-full items-center gap-4 rounded-3xl border-[2.5px] border-[#DADBEA] p-4 hover:border-[#24243A]"
          >
            <span className="eh-isle w-[104px] flex-none">
              <Art src={`islands/map-${item.theme}`} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="eh-title block text-[21px]">{item.title}</span>
              <span className="block text-[15px] text-[#4A4C66]">
                {item.classroomName ? `${item.classroomName}, ` : ""}
                {item.completedAt ? "selesai" : `${item.completedNodes} dari ${item.totalRequiredNodes} aktivitas`}
              </span>
              <Meter label={`Kemajuan ${item.title}`} value={item.completedNodes} max={item.totalRequiredNodes} className="mt-2 !h-2.5" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function LibraryClient() {
  const materials = useApi<MaterialListItem[]>("/materials?limit=100");
  const adventures = useApi<LearningContextSummaryDTO[]>("/learning-contexts");
  const owned = useApi<TeacherAdventureDTO[]>("/adventures");
  const unopened = owned.data?.filter((item) => item.state === "READY") ?? [];
  return (
    <div className="mx-auto flex max-w-[940px] flex-col gap-6 px-5 pb-14 pt-8 md:px-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="eh-title text-[clamp(34px,4.4vw,48px)]">Pustaka</h1>
          <p className="text-[#4A4C66]">Materimu sendiri. Cuma kamu yang bisa lihat.</p>
        </div>
        <Link href="/learn/new" className="eh-btn eh-btn-primary max-md:w-full">
          <Plus aria-hidden="true" className="h-6 w-6" strokeWidth={3.4} />
          Tambah materi
        </Link>
      </div>
      <Loaded state={materials} loading="Lagi ambil bukumu">
        {(list) => <Bookshelf materials={list} onDeleted={(id) => materials.mutate((all) => all.filter((m) => m.id !== id))} />}
      </Loaded>
      <section aria-labelledby="petualanganmu" className="mt-4 flex flex-col gap-4">
        <h2 id="petualanganmu" className="eh-title text-[30px]">
          Petualanganmu
        </h2>
        {owned.error ? <FormError>Petualangan yang belum dibuka gagal diambil. {owned.error}</FormError> : null}
        {unopened.length ? (
          <ul className="flex flex-col gap-3">
            {unopened.map((item) => (
              <Unopened key={item.versionId} item={item} />
            ))}
          </ul>
        ) : null}
        <Loaded state={adventures} loading="Lagi ambil petualanganmu">
          {(list) => <Adventures items={list} />}
        </Loaded>
      </section>
      <section className="mt-3 flex flex-col items-center gap-x-6 gap-y-4 rounded-[28px] bg-[#EEE9FF] px-7 py-[22px] text-center md:flex-row md:text-left">
        <div className="w-[120px] flex-none">
          <Art src="paper" />
        </div>
        <div className="flex-1">
          <h2 className="eh-title text-[28px]">UjianKu klasik</h2>
          <p className="text-[#3A3B57]">Mau langsung latihan soal ulangan? Pilih mapel, atur jumlah soalnya, kerjakan.</p>
        </div>
        <Link href="/exam/setup" className="eh-btn eh-btn-white">
          Bikin soal
        </Link>
      </section>
    </div>
  );
}
