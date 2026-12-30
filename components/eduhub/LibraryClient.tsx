"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2, X } from "lucide-react";
import type { LearningContextSummaryDTO, MaterialListItem, TeacherAdventureDTO } from "@/types/eduhub";
import { activateAdventure, api, failureMessage, useApi } from "./api";
import { SaveLink } from "./guest";
import { useViewer } from "./Viewer";
import { ConfirmDialog } from "./ConfirmDialog";
import { FormError, Loaded, Meter, Segmented, StateMessage } from "./ui";
import { Board, Isle, PAGE, PageHead, THEME_ART, THEME_ISLE } from "@/components/kertas/kit";
import { Cut } from "@/components/kertas/parts";
import type { SpriteName } from "@/components/kertas/sprites";
import { CardsSkeleton, ShelfSkeleton } from "./PanelLoading";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";
import { localeTag } from "@/lib/i18n/dates";

const BOOKS: SpriteName[] = ["tegakH", "tegakM", "tegakU", "tegakB", "tegakK"];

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
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5">
          <label className="block w-full md:max-w-[420px]">
            <span className="sr-only">{t("Cari materi")}</span>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("Cari judul")} className="eh-field !rounded-full" />
          </label>
          <Segmented label={t("Saring materi")} value={filter} onChange={setFilter} options={FILTERS.map((item) => ({ value: item.value, label: t(item.label) }))} />
        </div>
      ) : null}
      {shown.length === 0 && materials.length ? (
        <Board>
          <StateMessage
            title={t("Nggak ketemu")}
            action={
              <button
                type="button"
                className="eh-btn eh-btn-primary"
                onClick={() => {
                  setQuery("");
                  setFilter("semua");
                }}
              >
                {t("Tampilkan semua")}
              </button>
            }
          >
            {t("Coba kata lain, atau tampilkan semua materi.")}
          </StateMessage>
        </Board>
      ) : (
        <ul data-watch="1" suppressHydrationWarning className="grid grid-cols-2 items-start gap-y-9 pt-3 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
          {shown.map((item, index) => {
            const on = item.id === selectedId;
            return (
              <li key={item.id}>
                <button type="button" aria-pressed={on} onClick={() => setSelectedId(on ? null : item.id)} className="k-book">
                  <span className="k-book-art">
                    <Cut name={BOOKS[index % BOOKS.length]} width="100%" className="k-stand" delay={Math.min(index, 8) * 90} />
                    <span className="absolute left-[34%] top-[27%] w-1/2 text-center text-[15px] font-black sm:text-lg">{extensionOf(item.fileName)}</span>
                  </span>
                  <span className="k-plank" />
                  <span className="block px-2 pt-3.5">
                    <span className="eh-title line-clamp-2 break-words text-lg !leading-[1.12] md:text-[21px]">{titleOf(item.fileName)}</span>
                    <span className="k-tag mt-2" style={item.hasAdventure ? { background: "#BFF0D2" } : undefined}>
                      {item.hasAdventure ? t("Jadi petualangan") : t("Siap dipakai")}
                    </span>
                    <span className="mt-1 block text-[15px] font-extrabold">{dateOf(item.createdAt)}</span>
                  </span>
                </button>
              </li>
            );
          })}
          <li>
            <Link href="/learn/new" className="k-book">
              <span className="k-book-art">
                <span className="block aspect-[330/435] px-[4%] pb-[7px] pt-[3%]">
                  <span className="grid h-full place-items-center rounded-[14px_24px_24px_14px] border-[5px] border-dashed border-white bg-white/25">
                    <Plus aria-hidden="true" className="h-14 w-14" strokeWidth={3.4} />
                  </span>
                </span>
              </span>
              <span className="k-plank" />
              <span className="block px-2 pt-3.5">
                <span className="eh-title block text-lg !leading-[1.12] md:text-[21px]">{t("Buku berikutnya")}</span>
                <span className="mt-1 block text-[15px] font-extrabold">{t("PDF, Word, atau PowerPoint")}</span>
              </span>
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
          data-board="1"
          className="k-card eh-pop sticky bottom-[calc(var(--tabs,0px)+22px)] z-10 flex flex-col gap-4 p-5 md:bottom-6 md:flex-row md:items-center"
        >
          <div className="min-w-0 flex-1">
            <h3 className="eh-title break-words text-[23px]">{titleOf(selected.fileName)}</h3>
            <p className="text-[#4B3F6B]">
              {t("{fileName}, {count} karakter terbaca.", { fileName: extensionOf(selected.fileName), count: selected.charCount.toLocaleString(localeTag()) })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label={t("Hapus {fileName}", { fileName: selected.fileName })}
              onClick={() => setConfirming(true)}
              className="eh-up grid h-[54px] w-[54px] flex-none cursor-pointer place-items-center rounded-full bg-[#FFE1E6] text-[#96203A] hover:bg-[#FFD3DA]"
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
              className="grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-xl text-[#4B3F6B] max-md:hidden"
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
    <li>
      <AdventureCard theme={item.theme} title={item.title} note={t("{topicCount} pos, belum pernah dibuka", { topicCount: item.topicCount })}>
        <FormError>{error}</FormError>
        <button type="button" disabled={busy} onClick={() => void open()} className="eh-btn eh-btn-gold w-full">
          {busy ? t("Membuka") : t("Jelajahi")}
        </button>
      </AdventureCard>
    </li>
  );
}

function AdventureCard({ theme, title, note, progress, children }: { theme: string; title: string; note: string; progress?: ReactNode; children: ReactNode }) {
  return (
    <Board className="flex h-full flex-col gap-[18px]">
      <div className="flex flex-1 items-center gap-5">
        <div className="w-[110px] flex-none md:w-[150px]">
          <Isle isle={THEME_ISLE[theme] ?? "pulauH"} art={THEME_ART[theme] ?? "pohon1"} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="eh-title break-words text-[22px] md:text-[27px]">{title}</h3>
          <p className="mb-2.5 mt-1">{note}</p>
          {progress}
        </div>
      </div>
      {children}
    </Board>
  );
}

function Adventures({ items }: { items: LearningContextSummaryDTO[] }) {
  const t = useT();
  if (items.length === 0) {
    return (
      <Board>
        <p className="text-lg font-extrabold">{t("Belum ada. Petualangan yang kamu bikin dari topik atau materi bakal muncul di sini.")}</p>
      </Board>
    );
  }
  return (
    <ul data-watch="1" suppressHydrationWarning className="grid grid-cols-1 gap-[26px] lg:grid-cols-2">
      {items.map((item) => (
        <li key={item.contextId}>
          <AdventureCard
            theme={item.theme}
            title={item.title}
            note={`${item.classroomName ? `${item.classroomName}, ` : ""}${item.completedAt ? t("selesai") : t("{completedNodes} dari {totalRequiredNodes} aktivitas", { completedNodes: item.completedNodes, totalRequiredNodes: item.totalRequiredNodes })}`}
            progress={<Meter label={t("Kemajuan {title}", { title: item.title })} value={item.completedNodes} max={item.totalRequiredNodes} tone="#2FC98B" track="#E6E0F5" className="!h-3.5" />}
          >
            <Link href={`/learn/adventures/${item.contextId}`} aria-label={`${item.completedAt ? t("Buka lagi") : t("Lanjutkan")} ${item.title}`} className="eh-btn eh-btn-ink w-full">
              {item.completedAt ? t("Buka lagi") : t("Lanjutkan")}
            </Link>
          </AdventureCard>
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
    <div className={PAGE}>
      <PageHead title={t("Pustakamu")} note={t("Materimu sendiri. Cuma kamu yang bisa lihat.")}>
        <Link href="/learn/new" className="eh-btn eh-btn-primary eh-btn-lg">
          {guest ? t("Tulis topik") : t("Tambah materi")}
        </Link>
      </PageHead>
      {guest ? (
        <Board>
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
        </Board>
      ) : (
        <Loaded state={materials} loading={t("Lagi ambil bukumu")} skeleton={<ShelfSkeleton />}>
          {(list) => <Bookshelf materials={list} onDeleted={(id) => materials.mutate((all) => all.filter((m) => m.id !== id))} />}
        </Loaded>
      )}
      <section aria-labelledby="petualanganmu" className="mt-2 flex flex-col gap-[18px]">
        <h2 id="petualanganmu" className="eh-title text-[30px] md:text-[40px]">
          {t("Petualanganmu")}
        </h2>
        {owned.error ? <Board><FormError>{t("Petualangan yang belum dibuka gagal diambil. {error}", { error: owned.error })}</FormError></Board> : null}
        {unopened.length ? (
          <ul data-watch="1" suppressHydrationWarning className="mb-2 grid grid-cols-1 gap-[26px] lg:grid-cols-2">
            {unopened.map((item) => (
              <Unopened key={item.versionId} item={item} />
            ))}
          </ul>
        ) : null}
        <Loaded state={adventures} loading={t("Lagi ambil petualanganmu")} skeleton={<CardsSkeleton />}>
          {(list) => <Adventures items={list} />}
        </Loaded>
      </section>
      <Board tone="#FFD23F" className="flex flex-col items-center gap-x-7 gap-y-4 text-center md:flex-row md:text-left">
        <Cut name="kartu" width={160} style={{ rotate: "-4deg" }} />
        <div className="flex-1">
          <h2 className="eh-title text-[27px]">{t("Latihan ujian")}</h2>
          <p className="mt-1 text-lg">{t("Pilih mapel, atur jumlah soalnya, terus kerjakan pakai timer.")}</p>
        </div>
        <Link href="/exam/setup" className="eh-btn eh-btn-ink max-md:w-full">
          {t("Bikin soal")}
        </Link>
      </Board>
    </div>
  );
}
