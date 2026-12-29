"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Plus, Trash2, X } from "lucide-react";
import type { LearningContextSummaryDTO, MaterialListItem, TeacherAdventureDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { activateAdventure, api, failureMessage, useApi } from "./api";
import { SaveLink } from "./guest";
import { useViewer } from "./Viewer";
import { ConfirmDialog } from "./ConfirmDialog";
import { Art, FormError, Loaded, Meter, StateMessage } from "./ui";
import { CardsSkeleton, ShelfSkeleton } from "./PanelLoading";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";
import { localeTag } from "@/lib/i18n/dates";

const COVERS = [
  ["#6FD39A", "#2B8F58"],
  ["#FF9DAD", "#B52E47"],
  ["#A998F5", "#4830A9"],
  ["#8FD2FA", "#0369A1"],
  ["#FFD98A", "#C98A12"],
] as const;

const FILTERS = [
  { value: "semua", label: msg("Semua") },
  { value: "jadi", label: msg("Sudah jadi") },
  { value: "belum", label: msg("Belum") },
] as const;
type Filter = (typeof FILTERS)[number]["value"];

const extensionOf = (name: string) => (/\.(pdf|docx|pptx)$/i.exec(name)?.[1] ?? "file").toUpperCase();
const titleOf = (name: string) => name.replace(/\.(pdf|docx|pptx)$/i, "");
const dateOf = (iso: string) =>
  new Date(iso).toLocaleDateString(localeTag(), { day: "numeric", month: "long", year: "numeric" });

function Shelf() {
  return <span aria-hidden="true" className="eh-shelf" />;
}

function Bookshelf({ materials, onDeleted }: { materials: MaterialListItem[]; onDeleted: (id: string) => void }) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const shown = materials.filter(
    (item) => item.fileName.toLowerCase().includes(query.trim().toLowerCase()) && (filter === "semua" || item.hasAdventure === (filter === "jadi"))
  );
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
      {materials.length ? (
        <div className="flex flex-wrap items-center gap-3">
        <label className="block w-full md:max-w-[350px]">
          <span className="sr-only">{t("Cari materi")}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("Cari judul")}
            className="eh-field !min-h-[46px] !rounded-full"
          />
        </label>
        <div role="group" aria-label={t("Saring materi")} className="flex gap-2 max-md:-mx-5 max-md:overflow-x-auto max-md:px-5 max-md:[scrollbar-width:none] md:flex-wrap">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={cn(
                "eh-up min-h-[46px] flex-none cursor-pointer rounded-full border-[2.5px] px-[18px] text-base font-black",
                filter === item.value ? "border-[#24243A] bg-[#24243A] text-white" : "border-[#DADBEA] bg-white hover:border-[#24243A]"
              )}
            >
              {t(item.label)}
            </button>
          ))}
        </div>
        </div>
      ) : null}
      {shown.length === 0 && materials.length ? (
        <StateMessage
          title={t("Nggak ketemu")}
          action={
            <button type="button" className="eh-btn eh-btn-white" onClick={() => {
                setQuery("");
                setFilter("semua");
              }}>
              {t("Tampilkan semua")}
            </button>
          }
        >
          {t("Coba kata lain, atau tampilkan semua materi.")}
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
                      <BookOpen aria-hidden="true" className="mb-3 h-[62px] w-[62px]" strokeWidth={2.2} fill="#fff" />
                      <span className="rounded-full border-[2.5px] border-[#24243A] bg-white px-3 text-sm font-black">{extensionOf(item.fileName)}</span>
                    </span>
                  </span>
                  <span className="eh-title mt-9 line-clamp-2 break-words text-xl">{titleOf(item.fileName)}</span>
                  <span className={cn("block text-base font-extrabold", item.hasAdventure ? "text-[#167A4B]" : "text-[#4830A9]")}>
                    {item.hasAdventure ? t("Sudah jadi petualangan") : t("Siap dipakai")}
                  </span>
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
              <span className="eh-title mt-9 block text-xl">{t("Buku berikutnya")}</span>
              <span className="block text-[15px] text-[#4A4C66]">{t("PDF, Word, atau PowerPoint")}</span>
            </Link>
          </li>
        </ul>
      )}
      <FormError>{error}</FormError>
      {selected ? (
        <div
          role="region"
          data-picked
          aria-label={t("Materi terpilih")}
          className="eh-pop sticky bottom-[calc(var(--tabs,0px)+12px)] z-10 flex flex-col gap-4 rounded-[26px] border-[2.5px] border-[#24243A] bg-white p-5 shadow-[0_6px_0_#24243A] md:bottom-6 md:flex-row md:items-center"
        >
          <div className="min-w-0 flex-1">
            <h3 className="eh-title break-words text-[23px]">{titleOf(selected.fileName)}</h3>
            <p className="text-[#4A4C66]">
              {t("{fileName}, {count} karakter terbaca.", { fileName: extensionOf(selected.fileName), count: selected.charCount.toLocaleString(localeTag()) })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={t("Hapus {fileName}", { fileName: selected.fileName })}
              onClick={() => setConfirming(true)}
              className="eh-up grid h-[54px] w-[54px] flex-none cursor-pointer place-items-center rounded-[17px] border-[2.5px] border-[#DADBEA] text-[#96203A] hover:bg-[#FFE8EC]"
            >
              <Trash2 aria-hidden="true" className="h-6 w-6" />
            </button>
            <Link href={`/learn/new?materi=${selected.id}`} className="eh-btn eh-btn-primary flex-1">
              {t("Bikin petualangan")}
            </Link>
            <button
              type="button"
              aria-label={t("Tutup")}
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
          title={t("Hapus materi ini?")}
          confirmLabel={t("Hapus")}
          busy={busy}
          onClose={() => setConfirming(false)}
          onConfirm={() => void remove(selected)}
        >
          {t("{fileName} akan hilang dari pustaka. Petualangan yang sudah jadi tetap ada.", { fileName: titleOf(selected.fileName) })}
        </ConfirmDialog>
      ) : null}
    </>
  );
}

/** Petualangan yang sudah jadi tapi belum pernah dibuka. */
function Unopened({ item }: { item: TeacherAdventureDTO }) {
  const t = useT();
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
    <li className="eh-wiggle flex flex-wrap items-center gap-4 rounded-3xl bg-[#FFF1D8] p-4">
      <div className="w-[88px] flex-none">
        <Art src={`islands/map-${item.theme}`} />
      </div>
      <div className="min-w-0 flex-[1_1_180px]">
        <h3 className="eh-title text-[21px]">{item.title}</h3>
        <p className="text-[15px] text-[#3A3B57]">{t("{topicCount} pos, belum pernah dibuka", { topicCount: item.topicCount })}</p>
        <FormError>{error}</FormError>
      </div>
      <button type="button" disabled={busy} onClick={() => void open()} className="eh-btn eh-btn-gold eh-btn-sm">
        {busy ? t("Membuka") : t("Jelajahi")}
      </button>
    </li>
  );
}

function Adventures({ items }: { items: LearningContextSummaryDTO[] }) {
  const t = useT();
  if (items.length === 0) {
    return (
      <p className="rounded-3xl bg-[#F7F7FC] px-6 py-5 text-[#4A4C66]">
        {t("Belum ada. Petualangan yang kamu bikin dari topik atau materi bakal muncul di sini.")}
      </p>
    );
  }
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.contextId}>
          <Link
            href={`/learn/adventures/${item.contextId}`}
            className="eh-up eh-wiggle flex h-full items-center gap-4 rounded-3xl border-[2.5px] border-[#DADBEA] p-4 hover:border-[#24243A]"
          >
            <span className="eh-isle w-[104px] flex-none">
              <Art src={`islands/map-${item.theme}`} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="eh-title block text-[21px]">{item.title}</span>
              <span className="block text-[15px] text-[#4A4C66]">
                {item.classroomName ? `${item.classroomName}, ` : ""}
                {item.completedAt ? t("Selesai") : t("{completedNodes} dari {totalRequiredNodes} aktivitas", { completedNodes: item.completedNodes, totalRequiredNodes: item.totalRequiredNodes })}
              </span>
              <Meter label={t("Kemajuan {title}", { title: item.title })} value={item.completedNodes} max={item.totalRequiredNodes} className="mt-2 !h-2.5" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function LibraryClient() {
  const t = useT();
  const guest = useViewer() === "guest";
  const materials = useApi<MaterialListItem[]>(guest ? null : "/materials?limit=100");
  const adventures = useApi<LearningContextSummaryDTO[]>("/learning-contexts");
  const owned = useApi<TeacherAdventureDTO[]>("/adventures");
  const unopened = owned.data?.filter((item) => item.state === "READY") ?? [];
  return (
    <div className="mx-auto flex max-w-[940px] flex-col gap-6 px-5 pb-24 pt-4 md:px-7 md:pb-14 md:pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4 max-md:-mb-2">
        <div>
          <h1 className="eh-title text-[clamp(34px,4.4vw,48px)] max-md:sr-only">{t("Pustaka")}</h1>
          <p className="text-[#4A4C66]">{t("Materimu sendiri. Cuma kamu yang bisa lihat.")}</p>
        </div>
        <Link href="/learn/new" className="eh-fab eh-btn eh-btn-primary">
          <Plus aria-hidden="true" className="h-6 w-6" strokeWidth={3.4} />
          {guest ? t("Tulis topik") : t("Tambah materi")}
        </Link>
      </div>
      {guest ? (
        <StateMessage
          mood="read"
          title={t("Unggah materi butuh akun")}
          action={
            <SaveLink next="/learn/library" className="eh-btn eh-btn-primary">
              {t("Masuk atau daftar")}
            </SaveLink>
          }
        >
          {t("Filemu disimpan di akunmu, jadi cuma kamu yang bisa lihat. Sambil coba, kamu bisa tulis topiknya dulu.")}
        </StateMessage>
      ) : (
        <Loaded state={materials} loading={t("Lagi ambil bukumu")} skeleton={<ShelfSkeleton />}>
          {(list) => <Bookshelf materials={list} onDeleted={(id) => materials.mutate((all) => all.filter((m) => m.id !== id))} />}
        </Loaded>
      )}
      <section aria-labelledby="petualanganmu" className="mt-4 flex flex-col gap-4">
        <h2 id="petualanganmu" className="eh-title text-[30px]">
          {t("Petualanganmu")}
        </h2>
        {owned.error ? <FormError>{t("Petualangan yang belum dibuka gagal diambil. {error}", { error: owned.error })}</FormError> : null}
        {unopened.length ? (
          <ul className="flex flex-col gap-3">
            {unopened.map((item) => (
              <Unopened key={item.versionId} item={item} />
            ))}
          </ul>
        ) : null}
        <Loaded state={adventures} loading={t("Lagi ambil petualanganmu")} skeleton={<CardsSkeleton />}>
          {(list) => <Adventures items={list} />}
        </Loaded>
      </section>
      <section className="eh-wiggle mt-3 flex flex-col items-center gap-x-6 gap-y-4 rounded-[28px] bg-[#EEE9FF] px-7 py-[22px] text-center md:flex-row md:text-left">
        <div className="w-[120px] flex-none">
          <Art src="paper" />
        </div>
        <div className="flex-1">
          <h2 className="eh-title text-[28px]">{t("Latihan ujian")}</h2>
          <p className="text-[#3A3B57]">{t("Mau langsung latihan soal ulangan? Pilih mapel, atur jumlah soalnya, kerjakan.")}</p>
        </div>
        <Link href="/exam/setup" className="eh-btn eh-btn-white">
          {t("Bikin soal")}
        </Link>
      </section>
    </div>
  );
}
