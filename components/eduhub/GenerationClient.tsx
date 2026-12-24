"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check } from "lucide-react";
import type {
  AdventureDraftDTO,
  GenerationJobStage,
  GenerationJobStatusDTO,
} from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { activateAdventure, api, ApiFailure, failureMessage, forgetActiveJob, useApi } from "./api";
import { Fox, FormError, Loaded, StateMessage } from "./ui";

const STAGES: { id: GenerationJobStage; label: string }[] = [
  { id: "prepare", label: "Membaca materi" },
  { id: "outline", label: "Menyusun pos" },
  { id: "content", label: "Menulis pelajaran dan soal" },
  { id: "verify", label: "Mengecek ulang jawaban" },
  { id: "persist", label: "Menyimpan petualangan" },
];
const DONE = new Set(["ready", "failed", "cancelled"]);
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function Ready({ job, forTeacher }: { job: GenerationJobStatusDTO; forTeacher: boolean }) {
  const router = useRouter();
  const draft = useApi<AdventureDraftDTO>(`/adventures/${job.resultAdventureId}/draft`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start(data: AdventureDraftDTO) {
    setBusy(true);
    setError("");
    try {
      const { contextId } = await activateAdventure(data.adventureId, data.versionId, data.revisionNo);
      router.replace(`/learn/adventures/${contextId}`);
    } catch (failure) {
      setError(failureMessage(failure));
      setBusy(false);
    }
  }

  return (
    <Loaded state={draft} loading="Hampir jadi">
      {(data) => (
        <div className="eh-pop flex w-full max-w-[560px] flex-col items-center gap-4 text-center">
          <div className="w-[160px]">
            <Fox mood="celebrate" />
          </div>
          <h1 className="eh-title text-[clamp(34px,5vw,50px)]">{forTeacher ? "Drafnya siap!" : "Petualanganmu siap!"}</h1>
          <p className="text-[19px] text-[#4A4C66]">
            {data.title}, {data.topics.length} pos.
            {data.sourceKind === "material" ? " Penjelasannya diambil dari materimu." : ""}
          </p>
          <ol className="flex w-full flex-col gap-2 rounded-3xl bg-[#F7F7FC] p-5 text-left">
            {data.topics.map((topic, index) => (
              <li key={topic.id} className="flex gap-3">
                <span className="eh-title text-[#4830A9]">{index + 1}</span>
                <span className="font-extrabold">{topic.title}</span>
              </li>
            ))}
          </ol>
          {data.sourceTruncated ? (
            <p className="text-base text-[#6E3F05]">
              Materinya panjang, jadi yang dipakai {data.sourceUsedChars.toLocaleString("id-ID")} dari{" "}
              {data.sourceTotalChars.toLocaleString("id-ID")} karakter.
            </p>
          ) : null}
          <p className="text-base text-[#4A4C66]">Disusun AI, jadi tetap bisa keliru. Kalau ada yang aneh, laporkan dari soalnya.</p>
          <FormError>{error}</FormError>
          {forTeacher ? (
            <Link href={`/teacher/adventures/${data.adventureId}/review`} className="eh-btn eh-btn-primary eh-btn-lg w-full max-w-[440px]">
              Tinjau dan ubah
            </Link>
          ) : (
            <button type="button" disabled={busy} onClick={() => void start(data)} className="eh-btn eh-btn-gold eh-btn-lg w-full max-w-[440px]">
              {busy ? "Membuka peta" : "Mulai jelajah"}
            </button>
          )}
        </div>
      )}
    </Loaded>
  );
}

export function GenerationClient({ jobId }: { jobId: string }) {
  const forTeacher = useSearchParams().get("untuk") === "guru";
  const back = forTeacher ? "/teacher" : "/learn/new";
  const [job, setJob] = useState<GenerationJobStatusDTO | null>(null);
  const [error, setError] = useState("");
  const [run, setRun] = useState(0);
  const [busy, setBusy] = useState(false);

  // Setiap putaran meminta server mengerjakan satu tahap, jadi kemajuannya nyata.
  useEffect(() => {
    let stopped = false;
    async function loop() {
      let failures = 0;
      while (!stopped) {
        try {
          const next = await api<GenerationJobStatusDTO>(`/generations/${jobId}/advance`, { method: "POST" });
          if (stopped) return;
          failures = 0;
          setJob(next);
          if (DONE.has(next.state)) return forgetActiveJob();
          await wait(1200);
        } catch (failure) {
          if (stopped) return;
          failures += 1;
          const temporary = failure instanceof ApiFailure && (failure.status === 0 || failure.status >= 429);
          if (!temporary || failures > 4) return setError(failureMessage(failure));
          await wait(2500 * failures);
        }
      }
    }
    void loop();
    return () => {
      stopped = true;
    };
  }, [jobId, run]);

  async function act(action: "cancel" | "retry") {
    setBusy(true);
    try {
      setJob(await api<GenerationJobStatusDTO>(`/generations/${jobId}/${action}`, { method: "POST" }));
      if (action === "retry") setRun((value) => value + 1);
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  const current = STAGES.findIndex((stage) => stage.id === job?.stage);

  let content;
  if (error) {
    content = (
      <StateMessage
        role="alert"
        title="Sambungannya putus"
        action={
          <button
            type="button"
            className="eh-btn eh-btn-primary"
            onClick={() => {
              setError("");
              setRun((value) => value + 1);
            }}
          >
            Lanjutkan
          </button>
        }
      >
        {error} Pekerjaan yang sudah selesai tetap tersimpan.
      </StateMessage>
    );
  } else if (job?.state === "ready" && job.resultAdventureId) {
    content = <Ready job={job} forTeacher={forTeacher} />;
  } else if (job?.state === "failed") {
    content = (
      <StateMessage
        role="alert"
        mood="encourage"
        title="Belum jadi"
        action={
          <>
            {job.errorCode !== "SOURCE_TOO_THIN" ? (
              <button type="button" disabled={busy} className="eh-btn eh-btn-primary" onClick={() => void act("retry")}>
                Coba lagi
              </button>
            ) : null}
            <Link href={back} className="eh-btn eh-btn-white">
              Ganti materi
            </Link>
          </>
        }
      >
        {job.errorMessage}
      </StateMessage>
    );
  } else if (job?.state === "cancelled") {
    content = (
      <StateMessage title="Dibatalkan" action={<Link href={back} className="eh-btn eh-btn-primary">Bikin yang lain</Link>}>
        Petualangan ini nggak jadi dibuat.
      </StateMessage>
    );
  } else {
    content = (
      <div className="flex flex-col items-center gap-8">
        <div className="flex flex-wrap items-center justify-center gap-x-14 gap-y-6">
          <div className="w-[180px]">
            <Fox mood="thinking" />
          </div>
          <div>
            <h1 className="eh-title text-[40px]">Lagi disusun</h1>
            <p className="text-[#4A4C66]">Biasanya satu sampai tiga menit. Biarkan halaman ini terbuka.</p>
            <ul aria-live="polite" className="mt-5 flex flex-col gap-3.5">
              {STAGES.map((stage, index) => {
                const done = index < current;
                const now = index === current;
                return (
                  <li
                    key={stage.id}
                    aria-current={now ? "step" : undefined}
                    className={cn("flex items-center gap-3 text-[19px] font-extrabold", done || now ? "text-[#24243A]" : "text-[#686A82]")}
                  >
                    <span
                      className={cn(
                        "grid h-8 w-8 flex-none place-items-center rounded-full border-[2.5px] text-white",
                        done ? "border-[#167A4B] bg-[#167A4B]" : now ? "animate-pulse border-[#6346D9] bg-[#EEE9FF]" : "border-[#C9CBDE]"
                      )}
                    >
                      {done ? <Check aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={4} /> : null}
                    </span>
                    {stage.label}
                    <span className="sr-only">{done ? "selesai" : now ? "sedang dikerjakan" : "menunggu"}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <button type="button" disabled={busy || !job} onClick={() => void act("cancel")} className="eh-link min-h-11 cursor-pointer disabled:opacity-50">
          Batalkan
        </button>
      </div>
    );
  }
  return <main className="flex min-h-dvh flex-col items-center justify-center px-5 py-10">{content}</main>;
}
