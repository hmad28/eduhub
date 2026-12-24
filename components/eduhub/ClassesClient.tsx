"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, MessagesSquare, Play, Trophy } from "lucide-react";
import type { ClassroomDetailDTO, ClassroomPublicationDTO, ClassroomSummaryDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, newRequestId, useApi } from "./api";
import { Art, Cloud, Fox, FormError, Loaded, StateMessage, UnreadBadge } from "./ui";

// Kode dari aplikasi 8 karakter; kode contoh dari seed lebih panjang dan memakai strip.
const CODE_MIN = 6;
const CODE_MAX = 24;

function JoinForm({ onJoined }: { onJoined: (id: string) => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  async function join(event: React.FormEvent) {
    event.preventDefault();
    if (code.length < CODE_MIN) return setNote({ ok: false, text: "Kodenya kurang panjang. Cek lagi, ya." });
    setBusy(true);
    setNote(null);
    try {
      const joined = await api<{ id: string }>("/classes/join", { method: "POST", body: { code, requestId: newRequestId() } });
      setCode("");
      setNote({ ok: true, text: "Berhasil! Kamu sudah masuk kelas." });
      onJoined(joined.id);
    } catch (failure) {
      setNote({ ok: false, text: failureMessage(failure) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={join} className="flex min-w-0 flex-[1_1_340px] flex-col gap-3">
      <h1 className="eh-title text-[clamp(32px,4.2vw,46px)]">Punya kode dari guru?</h1>
      <label htmlFor="kode" className="font-extrabold">
        Kode kelas
      </label>
      <div className="flex flex-wrap gap-3.5">
        <input
          id="kode"
          value={code}
          onChange={(event) => {
            setCode(event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, CODE_MAX));
            setNote(null);
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby="pesan-kode"
          className="eh-field eh-title min-w-0 flex-[1_1_200px] !text-[26px] uppercase tracking-[.16em]"
        />
        <button type="submit" disabled={busy} className="eh-btn eh-btn-primary max-sm:w-full">
          {busy ? "Mengecek" : "Gabung"}
        </button>
      </div>
      <p id="pesan-kode" role="status" className={cn("min-h-[26px] font-extrabold", note?.ok ? "text-[#0F5A37]" : "text-[#96203A]")}>
        {note?.text}
      </p>
    </form>
  );
}

function Assignment({ classId, item, last }: { classId: string; item: ClassroomPublicationDTO; last: boolean }) {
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
            {done ? "Sudah selesai" : started ? `${item.completedNodes} dari ${item.totalRequiredNodes} aktivitas selesai` : "Belum dimulai"}
            {closed ? ", sudah ditutup guru" : ""}
          </p>
          <FormError>{error}</FormError>
        </div>
        {closed && !started ? null : (
          <button type="button" disabled={busy} onClick={() => void open()} className={cn("eh-btn eh-btn-sm max-sm:w-full", done ? "eh-btn-white" : "eh-btn-primary")}>
            {busy ? "Membuka" : done ? "Buka lagi" : started ? "Lanjutkan" : "Mulai"}
          </button>
        )}
      </div>
    </li>
  );
}

function ClassTasks({ classId }: { classId: string }) {
  const detail = useApi<ClassroomDetailDTO>(`/classes/${classId}`);
  return (
    <Loaded state={detail} loading="Lagi ambil tugasmu">
      {(data) => (
        <section aria-label="Tugas">
          <h2 className="eh-title mb-[18px] text-[26px]">Dari {data.teacherName}</h2>
          {data.publications.length ? (
            <ol className="flex flex-col gap-[26px]">
              {data.publications.map((item, index) => (
                <Assignment key={item.publicationId} classId={classId} item={item} last={index === data.publications.length - 1} />
              ))}
            </ol>
          ) : (
            <p className="rounded-3xl bg-[#F7F7FC] px-6 py-5 text-[#4A4C66]">Belum ada tugas. Nanti muncul di sini kalau gurumu sudah membagikan.</p>
          )}
        </section>
      )}
    </Loaded>
  );
}

export function ClassesClient() {
  const classes = useApi<ClassroomSummaryDTO[]>("/classes");
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div>
      <section className="relative overflow-clip bg-[#C4E7FF]">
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
      <div className="mx-auto flex max-w-[940px] flex-col gap-[26px] px-5 pb-14 pt-8 md:px-7">
        <Loaded state={classes} loading="Lagi cari kelasmu">
          {(all) => {
            const list = all.filter((item) => item.role === "student");
            const current = list.find((item) => item.id === chosen) ?? list[0];
            if (!current) {
              return (
                <StateMessage mood="idle" title="Belum gabung kelas">
                  Minta kode ke gurumu, lalu masukkan di atas. Belajar sendiri juga tetap bisa.
                </StateMessage>
              );
            }
            return (
              <>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-x-[18px] gap-y-2.5">
                    <h2 className="eh-title text-[32px]">Kelasmu</h2>
                    <Link href="/learn/leaderboard" className="eh-link flex min-h-11 items-center gap-2">
                      <Trophy aria-hidden="true" className="h-6 w-6" />
                      Peringkat kelas
                    </Link>
                  </div>
                  <div role="group" aria-label="Pilih kelas" className="mt-3.5 flex flex-wrap gap-3.5">
                    {list.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={item.id === current.id}
                        onClick={() => setChosen(item.id)}
                        className="eh-choice min-w-[220px] max-w-full px-5 py-3.5 max-sm:w-full"
                      >
                        <span className="eh-title block break-words text-[22px]">{item.name}</span>
                        <span className="block text-base text-[#4A4C66]">{item.publicationCount ? `${item.publicationCount} tugas` : "Belum ada tugas"}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <Link
                  href={`/learn/classes/${current.id}/chat`}
                  className="flex min-h-[76px] items-center gap-4 rounded-3xl bg-[#DDF1FF] px-5 py-3.5 transition-colors hover:bg-[#CDEAFF]"
                >
                  <MessagesSquare aria-hidden="true" className="h-9 w-9 flex-none text-[#0B4F78]" strokeWidth={2.4} />
                  <span className="min-w-0 flex-1">
                    <span className="eh-title block text-[23px]">Chat kelas</span>
                    <span className="block text-base text-[#2D4256]">Ngobrol sama guru dan teman sekelas</span>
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
            <Fox />
          </div>
          <p className="text-[#3A3B57]">Gurumu bisa lihat progres tugas kelas. Materi pribadimu tetap cuma kamu yang lihat.</p>
        </div>
      </div>
    </div>
  );
}
