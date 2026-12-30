"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ClassroomDetailDTO, ClassroomPublicationDTO, ClassroomSummaryDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, newRequestId, useApi } from "./api";
import { Board, PAGE } from "@/components/kertas/kit";
import { Cut, Diorama, Prop } from "@/components/kertas/parts";
import { FormError, Loaded, Meter, Segmented, UnreadBadge } from "./ui";
import { ClassesSkeleton, TasksSkeleton } from "./PanelLoading";
import { useT } from "@/components/i18n/LocaleProvider";

// Kode dari aplikasi 8 karakter; kode contoh dari seed lebih panjang dan memakai strip.
const CODE_MIN = 6;
const CODE_MAX = 24;

function JoinForm({ onJoined }: { onJoined: (id: string) => void }) {
  const t = useT();
  const field = useId();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function join(event: React.FormEvent) {
    event.preventDefault();
    if (code.length < CODE_MIN) return setNote({ ok: false, text: t("Kodenya kurang panjang. Cek lagi, ya.") });
    setBusy(true);
    setNote(null);
    try {
      const joined = await api<{ id: string }>("/classes/join", { method: "POST", body: { code, requestId: newRequestId() } });
      setCode("");
      setNote({ ok: true, text: t("Berhasil! Kamu sudah masuk kelas.") });
      onJoined(joined.id);
    } catch (failure) {
      setNote({ ok: false, text: failureMessage(failure) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={join}>
      <label htmlFor={field} className="block font-black">
        {t("Kode kelas dari gurumu")}
      </label>
      <div className="mt-2 flex flex-wrap gap-x-6 gap-y-3.5">
        <input
          id={field}
          value={code}
          onChange={(event) => {
            setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, CODE_MAX));
            setNote(null);
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby={`${field}-pesan`}
          className="eh-field min-w-0 flex-[1_1_240px] !text-2xl uppercase tracking-[.2em]"
        />
        <button type="submit" disabled={busy} className="eh-btn eh-btn-primary !px-10 max-sm:w-full">
          {busy ? t("Mengecek") : t("Gabung")}
        </button>
      </div>
      <p id={`${field}-pesan`} role="status" className={cn("mt-3 font-black", note ? (note.ok ? "text-[#0F5A37]" : "text-[#96203A]") : undefined)}>
        {note?.text ?? t("Gurumu bisa lihat progres tugas kelas. Materi pribadimu tetap cuma kamu yang lihat.")}
      </p>
    </form>
  );
}

const NOTES = [
  { tone: "#FFFFFF", tilt: "md:-rotate-1", art: "pohon1", width: 58 },
  { tone: "#FFD23F", tilt: "md:rotate-1", art: "katak", width: 62 },
  { tone: "#BFF0D2", tilt: "md:-rotate-[.7deg]", art: "bunga", width: 36 },
  { tone: "#CFEFFF", tilt: "md:rotate-[.7deg]", art: "kartu", width: 66 },
] as const;

function Assignment({ classId, item, order }: { classId: string; item: ClassroomPublicationDTO; order: number }) {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const done = item.completedAt !== null;
  const started = item.contextId !== null;
  const closed = item.archivedAt !== null;

  async function open() {
    if (item.contextId) return router.push(`/learn/adventures/${item.contextId}`);
    setBusy(true);
    setError("");
    try {
      const { contextId } = await api<{ contextId: string }>(`/classes/${classId}/publications/${item.publicationId}/start`, {
        method: "POST",
        body: { requestId: newRequestId() },
      });
      router.push(`/learn/adventures/${contextId}`);
    } catch (failure) {
      setError(failureMessage(failure));
      setBusy(false);
    }
  }

  const note = NOTES[order % NOTES.length];
  return (
    <li data-board="1" className={cn("k-card relative flex flex-col gap-2.5 px-[26px] pb-[26px] pt-[34px]", note.tilt)} style={{ background: note.tone }}>
      <span aria-hidden="true" className="k-tack" />
      <div className="flex justify-between gap-3">
        <h3 className="eh-title min-w-0 break-words text-[26px]">{item.title}</h3>
        <Cut name={note.art} width={note.width} />
      </div>
      <div className="mt-auto">
        <p className="mb-2 font-black">
          {done ? t("Sudah selesai") : started ? t("{completedNodes} dari {totalRequiredNodes} aktivitas", { completedNodes: item.completedNodes, totalRequiredNodes: item.totalRequiredNodes }) : t("Belum dimulai")}
          {closed ? t(", sudah ditutup guru") : ""}
        </p>
        <Meter label={t("Kemajuan {title}", { title: item.title })} value={item.completedNodes} max={item.totalRequiredNodes} tone="#2FC98B" track="rgba(36,20,63,.16)" className="!h-3.5" />
        <FormError>{error}</FormError>
        {closed && !started ? null : (
          <button type="button" disabled={busy} onClick={() => void open()} aria-label={`${done ? t("Buka lagi") : started ? t("Lanjutkan") : t("Mulai")} ${item.title}`} className="eh-btn eh-btn-ink mt-[18px] w-full">
            {busy ? t("Membuka") : done ? t("Buka lagi") : started ? t("Lanjutkan") : t("Mulai")}
          </button>
        )}
      </div>
    </li>
  );
}

/** Sekolah di atas pulau, dengan guru dan teman-temannya. */
function SchoolIsle() {
  return (
    <div className="mx-auto w-[min(330px,84vw)] flex-none lg:w-[min(470px,38vw)]">
      <Diorama width="100%" ratio="1 / .8">
        <Prop name="pulauK" size={100} x={50} bottom={0} z={-40} />
        <Prop name="sekolah" size={62} x={50} bottom={44} z={-20} delay={80} />
        <Prop name="pohon1" size={17} x={88} bottom={46} z={-10} delay={200} />
        <Prop name="r_ajar" size={27} x={18} bottom={40} z={40} delay={300} />
        <Prop name="av_kelinci" size={13} x={74} bottom={40} z={50} delay={400} />
        <Prop name="av_burung" size={12} x={88} bottom={40} z={50} delay={480} />
      </Diorama>
    </div>
  );
}

function ClassTasks({ classId }: { classId: string }) {
  const t = useT();
  const detail = useApi<ClassroomDetailDTO>(`/classes/${classId}`);
  return (
    <Loaded state={detail} loading={t("Lagi ambil tugasmu")} skeleton={<TasksSkeleton />}>
      {(data) => (
        <section aria-labelledby="tugas-kelas">
          <h2 id="tugas-kelas" className="eh-title mb-7 text-[30px] md:text-[38px]">
            {t("Tugas dari {teacherName}", { teacherName: data.teacherName })}
          </h2>
          {data.publications.length ? (
            <ol className="grid gap-[30px] sm:grid-cols-2 md:gap-[26px] xl:grid-cols-3">
              {data.publications.map((item, index) => (
                <Assignment key={item.publicationId} classId={classId} item={item} order={index} />
              ))}
            </ol>
          ) : (
            <Board>
              <p className="text-lg font-extrabold">{t("Belum ada tugas. Nanti muncul di sini kalau gurumu sudah membagikan.")}</p>
            </Board>
          )}
        </section>
      )}
    </Loaded>
  );
}

export function ClassesClient() {
  const t = useT();
  const classes = useApi<ClassroomSummaryDTO[]>("/classes");
  const [chosen, setChosen] = useState<string | null>(null);
  const join = (
    <Board>
      <h2 className="eh-title mb-2.5 text-[27px]">{classes.data?.some((item) => item.role === "student") ? t("Punya kode kelas lain?") : t("Punya kode dari guru?")}</h2>
      <JoinForm
        onJoined={(id) => {
          setChosen(id);
          classes.reload();
        }}
      />
    </Board>
  );
  return (
    <div className={PAGE}>
      <Loaded state={classes} loading={t("Lagi cari kelasmu")} skeleton={<ClassesSkeleton />}>
        {(all) => {
          const list = all.filter((item) => item.role === "student");
          const current = list.find((item) => item.id === chosen) ?? list[0];
          return (
            <>
              <div data-watch="1" suppressHydrationWarning className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0 max-w-[560px] flex-1">
                  <h1 className="eh-title break-words text-[clamp(44px,5.8vw,84px)] !leading-[.95]">{current ? current.name : t("Belum gabung kelas")}</h1>
                  <p className="mb-[18px] mt-2 text-xl font-extrabold leading-snug">
                    {!current
                      ? t("Minta kode ke gurumu, lalu masukkan di bawah. Belajar sendiri juga tetap bisa.")
                      : current.publicationCount
                        ? t("Ada {publicationCount} tugas dari gurumu.", { publicationCount: current.publicationCount })
                        : t("Belum ada tugas dari gurumu.")}
                  </p>
                  {current ? (
                    <div className="flex flex-wrap gap-3.5">
                      <Link href={`/learn/classes/${current.id}/chat`} className="eh-btn eh-btn-primary">
                        {t("Chat kelas")}
                        <UnreadBadge count={current.unreadMessages} />
                      </Link>
                      <Link href="/learn/leaderboard" className="eh-btn eh-btn-white">
                        {t("Peringkat kelas")}
                      </Link>
                    </div>
                  ) : null}
                </div>
                <SchoolIsle />
              </div>
              {current && list.length > 1 ? (
                <Segmented label={t("Pilih kelas")} value={current.id} onChange={setChosen} options={list.map((item) => ({ value: item.id, label: item.name }))} />
              ) : null}
              {current ? <ClassTasks key={current.id} classId={current.id} /> : null}
              {join}
            </>
          );
        }}
      </Loaded>
    </div>
  );
}
