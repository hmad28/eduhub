"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, MessagesSquare, Play, Plus, Trophy } from "lucide-react";
import type { ClassroomDetailDTO, ClassroomPublicationDTO, ClassroomSummaryDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, newRequestId, useApi } from "./api";
import { Art, Cloud, Fox, FormError, Loaded, StateMessage, UnreadBadge, SubjectIcon } from "./ui";
import { Sheet } from "./Sheet";
import { ClassesSkeleton, TasksSkeleton } from "./PanelLoading";
import { useT } from "@/components/i18n/LocaleProvider";

// Kode dari aplikasi 8 karakter; kode contoh dari seed lebih panjang dan memakai strip.
const CODE_MIN = 6;
const CODE_MAX = 24;

function JoinForm({ onJoined, inSheet }: { onJoined: (id: string) => void; inSheet?: boolean }) {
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
    <form onSubmit={join} className={cn("flex min-w-0 flex-col gap-3", !inSheet && "flex-[1_1_340px]")}>
      {inSheet ? null : <h1 className="eh-title text-[clamp(28px,4.2vw,46px)]">{t("Punya kode dari guru?")}</h1>}
      <label htmlFor={field} className="font-extrabold">
        {t("Kode kelas")}
      </label>
      <div className="flex flex-wrap gap-3.5">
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
          className="eh-field eh-title min-w-0 flex-[1_1_200px] !text-[26px] uppercase tracking-[.16em]"
        />
        <button type="submit" disabled={busy} className="eh-btn eh-btn-primary max-sm:w-full">
          {busy ? t("Mengecek") : t("Gabung")}
        </button>
      </div>
      <p id={`${field}-pesan`} role="status" className={cn("min-h-[26px] font-extrabold", note?.ok ? "text-[#0F5A37]" : "text-[#96203A]")}>
        {note?.text}
      </p>
    </form>
  );
}

function Assignment({ classId, item, last }: { classId: string; item: ClassroomPublicationDTO; last: boolean }) {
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

  const Icon = done ? Check : started ? Play : BookOpen;
  return (
    <li className="eh-pin relative flex gap-[18px]">
      {last ? null : <span aria-hidden="true" className="absolute -bottom-9 left-[26px] top-[30px] w-[9px] rounded bg-[#E3E4EF]" />}
      <span aria-hidden="true" className={cn("eh-disc relative mt-1.5", done ? "eh-disc-done" : started && "eh-disc-now")}>
        <Icon className="h-6 w-6" strokeWidth={3} />
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-[18px] gap-y-2.5 pb-1.5">
        <div className="min-w-0 flex-[1_1_200px]">
          <h3 className="eh-title text-[22px]">{item.title}</h3>
          <p className={cn("font-extrabold", done ? "text-[#167A4B]" : started ? "text-[#4830A9]" : "text-[#5A5D75]")}>
            {done ? t("Sudah selesai") : started ? t("{completedNodes} dari {totalRequiredNodes} aktivitas selesai", { completedNodes: item.completedNodes, totalRequiredNodes: item.totalRequiredNodes }) : t("Belum dimulai")}
            {closed ? t(", sudah ditutup guru") : ""}
          </p>
          <FormError>{error}</FormError>
        </div>
        {closed && !started ? null : (
          <button type="button" disabled={busy} onClick={() => void open()} className={cn("eh-btn eh-btn-sm max-sm:w-full", done ? "eh-btn-white" : "eh-btn-primary")}>
            {busy ? t("Membuka") : done ? t("Buka lagi") : started ? t("Lanjutkan") : t("Mulai")}
          </button>
        )}
      </div>
    </li>
  );
}

function ClassTasks({ classId }: { classId: string }) {
  const t = useT();
  const detail = useApi<ClassroomDetailDTO>(`/classes/${classId}`);
  return (
    <Loaded state={detail} loading={t("Lagi ambil tugasmu")} skeleton={<TasksSkeleton />}>
      {(data) => (
        <section aria-label={t("Tugas")}>
          <h2 className="eh-title mb-[18px] text-[26px]">{t("Dari {teacherName}", { teacherName: data.teacherName })}</h2>
          {data.publications.length ? (
            <ol className="flex flex-col gap-[26px]">
              {data.publications.map((item, index) => (
                <Assignment key={item.publicationId} classId={classId} item={item} last={index === data.publications.length - 1} />
              ))}
            </ol>
          ) : (
            <p className="rounded-3xl bg-[#F7F7FC] px-6 py-5 text-[#4A4C66]">{t("Belum ada tugas. Nanti muncul di sini kalau gurumu sudah membagikan.")}</p>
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
  const [joining, setJoining] = useState(false);
  const joined = classes.data?.some((item) => item.role === "student") ?? true;
  return (
    <div>
      {/* Di HP, yang sudah punya kelas langsung melihat kelasnya. Kodenya pindah ke lembar bawah. */}
      <section className={cn("relative overflow-clip bg-[#C4E7FF]", joined && "max-md:hidden")}>
        <Cloud className="left-[46%] top-6 w-28" />
        <Cloud className="right-[2%] top-8 w-36" delay={6} />
        <div className="relative mx-auto flex max-w-[940px] flex-wrap-reverse items-center justify-center gap-x-10 gap-y-4 px-5 pb-5 pt-8 md:px-7">
          <JoinForm
            onJoined={(id) => {
              setChosen(id);
              classes.reload();
            }}
          />
          <div className="w-[min(300px,70%)]">
            <Art src="islands/school" className="eh-float" priority />
          </div>
        </div>
      </section>
      <div className="mx-auto flex max-w-[940px] flex-col gap-[26px] px-5 pb-10 pt-5 md:px-7 md:pb-14 md:pt-8">
        <Loaded state={classes} loading={t("Lagi cari kelasmu")} skeleton={<ClassesSkeleton />}>
          {(all) => {
            const list = all.filter((item) => item.role === "student");
            const current = list.find((item) => item.id === chosen) ?? list[0];
            if (!current) {
              return (
                <StateMessage mood="idle" title={t("Belum gabung kelas")}>
                  {t("Minta kode ke gurumu, lalu masukkan di atas. Belajar sendiri juga tetap bisa.")}
                </StateMessage>
              );
            }
            return (
              <>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-x-[18px] gap-y-2.5">
                    <h2 className="eh-title text-[32px] max-md:text-[26px]">{t("Kelasmu")}</h2>
                    <Link href="/learn/leaderboard" className="eh-link flex min-h-11 items-center gap-2">
                      <Trophy aria-hidden="true" className="h-6 w-6" />
                      {t("Peringkat kelas")}
                    </Link>
                  </div>
                  <div role="group" aria-label={t("Pilih kelas")} className="mt-3.5 flex flex-wrap gap-3.5">
                    {list.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={item.id === current.id}
                        onClick={() => setChosen(item.id)}
                        className="eh-choice flex min-w-[220px] max-w-full items-center gap-3.5 px-3.5 py-3 max-sm:w-full"
                      >
                        <span aria-hidden="true" className="grid h-[54px] w-[54px] flex-none place-items-center rounded-2xl bg-[#A0EBC0]">
                          <SubjectIcon id="ipa" size={38} />
                        </span>
                        <span className="min-w-0">
                        <span className="eh-title block break-words text-[22px]">{item.name}</span>
                        <span className="block text-base text-[#4A4C66]">{item.publicationCount ? t("{publicationCount} tugas", { publicationCount: item.publicationCount }) : t("Belum ada tugas")}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={() => setJoining(true)} className="mt-3 flex min-h-[54px] w-full cursor-pointer items-center justify-center gap-2 rounded-[22px] border-[2.5px] border-dashed border-[#6346D9] font-black text-[#4830A9] active:bg-[#F4F1FF] md:hidden">
                    <Plus aria-hidden="true" className="h-5 w-5" strokeWidth={3.4} />
                    {t("Gabung kelas lain")}
                  </button>
                </div>
                <Link
                  href={`/learn/classes/${current.id}/chat`}
                  className="eh-up flex min-h-[76px] items-center gap-4 rounded-3xl bg-[#DDF1FF] px-5 py-3.5 hover:bg-[#CDEAFF]"
                >
                  <MessagesSquare aria-hidden="true" className="h-9 w-9 flex-none text-[#0B4F78]" strokeWidth={2.4} />
                  <span className="min-w-0 flex-1">
                    <span className="eh-title block text-[23px]">{t("Chat kelas")}</span>
                    <span className="block text-base text-[#2D4256]">{t("Ngobrol sama guru dan teman sekelas")}</span>
                  </span>
                  <UnreadBadge count={current.unreadMessages} />
                </Link>
                <ClassTasks key={current.id} classId={current.id} />
              </>
            );
          }}
        </Loaded>
        <div className="flex items-center gap-[18px] rounded-3xl bg-[#FFF1D8] px-[22px] py-4">
          <div className="w-16 flex-none">
            <Fox mood="look" />
          </div>
          <p className="text-[#3A3B57]">{t("Gurumu bisa lihat progres tugas kelas. Materi pribadimu tetap cuma kamu yang lihat.")}</p>
        </div>
      </div>
      {joining ? (
        <Sheet title={t("Punya kode dari guru?")} onClose={() => setJoining(false)}>
          <JoinForm
            inSheet
            onJoined={(id) => {
              setChosen(id);
              setJoining(false);
              classes.reload();
            }}
          />
        </Sheet>
      ) : null}
    </div>
  );
}
