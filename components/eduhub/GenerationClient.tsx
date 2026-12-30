"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type {
  AdventureDraftDTO,
  GenerationJobStage,
  GenerationJobStatusDTO,
} from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { activateAdventure, api, ApiFailure, failureMessage, forgetActiveJob, useApi } from "./api";
import { Fox, FormError, Loaded, Meter, StateMessage } from "./ui";
import { Board, GhostIsle, ISLES, Isle } from "@/components/kertas/kit";
import { PaperPage } from "@/components/kertas/PaperPage";
import { Cut } from "@/components/kertas/parts";
import type { SpriteName } from "@/components/kertas/sprites";
import { WaitingQuiz } from "./WaitingQuiz";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";
import { localeTag } from "@/lib/i18n/dates";

const STAGES: { id: GenerationJobStage; label: string }[] = [
  { id: "prepare", label: msg("Membaca materi") },
  { id: "outline", label: msg("Menyusun pos") },
  { id: "content", label: msg("Menulis pelajaran dan soal") },
  { id: "verify", label: msg("Mengecek ulang jawaban") },
  { id: "persist", label: msg("Menyimpan petualangan") },
];
// Porsi tiap tahap mengikuti lama kerjanya: menulis isi pos paling lama. Tahap "content" diisi per pos.
const SHARE: Record<GenerationJobStage, number> = { prepare: 4, outline: 14, content: 60, verify: 18, persist: 4 };

/** Hanya menghitung tahap dan pos yang benar-benar sudah selesai di server. */
function percentDone(job: GenerationJobStatusDTO | null): number {
  if (!job) return 0;
  const current = STAGES.findIndex((stage) => stage.id === job.stage);
  const before = STAGES.slice(0, current).reduce((sum, stage) => sum + SHARE[stage.id], 0);
  const written = job.topics.filter((topic) => topic.written).length;
  return Math.round(before + (job.stage === "content" && job.topics.length ? (SHARE.content * written) / job.topics.length : 0));
}

const DONE = new Set(["ready", "failed", "cancelled"]);
const PEEK_MS = 2500;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function Ready({ job, forTeacher }: { job: GenerationJobStatusDTO; forTeacher: boolean }) {
  const t = useT();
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
    <Loaded state={draft} loading={t("Hampir jadi")}>
      {(data) => (
        <div className="flex w-full flex-col items-center gap-6 text-center">
          <h1 className="eh-title text-[clamp(40px,5.4vw,76px)] !leading-none">{forTeacher ? t("Drafnya siap!") : t("Pulaumu udah jadi!")}</h1>
          <p className="text-[clamp(18px,1.6vw,22px)] font-extrabold">
            {t("{title}, {length} pos.", { title: data.title, length: data.topics.length })} {data.sourceKind === "material" ? t("Penjelasannya diambil dari materimu.") : null}
          </p>
          <TopicIsles topics={data.topics.map((topic) => ({ title: topic.title, written: true }))} />
          <Board className="flex w-full max-w-[860px] flex-col items-center gap-x-8 gap-y-4 text-center md:flex-row md:text-left">
            <Cut name="r_joget" width={120} />
            <div className="min-w-0 flex-1">
              {data.sourceTruncated ? (
                <p className="mb-1.5">
                  {t("Materinya panjang, jadi yang dipakai {count} dari {total} karakter.", { count: data.sourceUsedChars.toLocaleString(localeTag()), total: data.sourceTotalChars.toLocaleString(localeTag()) })}
                </p>
              ) : null}
              <p>{t("Disusun AI, jadi tetap bisa keliru. Kalau ada yang aneh, laporkan dari soalnya.")}</p>
              {error ? <FormError>{error}</FormError> : null}
            </div>
            {forTeacher ? (
              <Link href={`/teacher/adventures/${data.adventureId}/review`} className="eh-btn eh-btn-gold eh-btn-lg max-md:w-full">
                {t("Tinjau dan ubah")}
              </Link>
            ) : (
              <button type="button" disabled={busy} onClick={() => void start(data)} className="eh-btn eh-btn-gold eh-btn-lg max-md:w-full">
                {busy ? t("Membuka peta") : t("Mulai jelajah")}
              </button>
            )}
          </Board>
        </div>
      )}
    </Loaded>
  );
}

const ART: SpriteName[] = ["bunga", "pohon1", "katak", "jamur", "semak"];
const DROP = ["", "lg:mt-14", "lg:mt-3", "lg:mt-[70px]", "lg:mt-6"];

/** Satu pulau untuk tiap pos. Garis putus-putusnya jadi pulau begitu posnya selesai ditulis di server. */
function TopicIsles({ topics }: { topics: { title: string; written: boolean }[] }) {
  const t = useT();
  const writing = topics.findIndex((topic) => !topic.written);
  return (
    <ol aria-live="polite" className="mt-1.5 flex flex-wrap justify-center gap-x-5 gap-y-[18px] md:gap-x-6">
      {topics.map((topic, index) => (
        <li key={`${index}-${topic.title}`} className={cn("flex w-[calc(50%-10px)] max-w-[156px] flex-col items-center md:w-[212px] md:max-w-none", DROP[index % DROP.length])}>
          {topic.written ? (
            <div className="eh-pop w-full">
              <Isle isle={ISLES[index % ISLES.length]} art={ART[index % ART.length]} ratio="1 / .8" />
            </div>
          ) : (
            <div className="w-full pb-3 pt-[22%]">
              <GhostIsle delay={index * 0.35} />
            </div>
          )}
          <span data-board="1" className="k-card relative -mt-[17%] w-[96%] !rounded-[20px] px-3.5 pb-3 pt-2.5 text-center">
            {topic.title ? <strong className="block break-words text-base font-black leading-tight md:text-lg md:leading-tight">{topic.title}</strong> : null}
            <span className="text-[15px] font-black text-[#5B2BE0]">{topic.written ? t("Jadi") : topic.title && index === writing ? t("Lagi ditulis") : t("Antre")}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function GenerationClient({ jobId }: { jobId: string }) {
  const t = useT();
  const forTeacher = useSearchParams().get("untuk") === "guru";
  const back = forTeacher ? "/teacher" : "/learn/new";
  const [job, setJob] = useState<GenerationJobStatusDTO | null>(null);
  const [error, setError] = useState("");
  const [run, setRun] = useState(0);
  const [busy, setBusy] = useState(false);

  // Setiap putaran meminta server mengerjakan satu tahap, jadi kemajuannya nyata.
  useEffect(() => {
    let stopped = false;
    // Selama satu tahap berjalan, tanya kemajuannya supaya pos yang baru jadi langsung terlihat.
    const peek = setInterval(() => {
      api<GenerationJobStatusDTO>(`/generations/${jobId}`)
        .then((latest) => {
          if (!stopped) setJob((old) => (old && !DONE.has(old.state) && !DONE.has(latest.state) && latest.updatedAt >= old.updatedAt ? latest : old));
        })
        .catch(() => {});
    }, PEEK_MS);
    async function loop() {
      let failures = 0;
      let mark = "";
      while (!stopped) {
        try {
          const next = await api<GenerationJobStatusDTO>(`/generations/${jobId}/advance`, { method: "POST" });
          if (stopped) return;
          failures = 0;
          setJob(next);
          if (DONE.has(next.state)) {
            clearInterval(peek);
            return forgetActiveJob();
          }
          // Maju terus tanpa jeda; menunggu hanya bila server sedang mengulang atau dikerjakan tab lain.
          const now = `${next.stage}:${next.topics.filter((topic) => topic.written).length}`;
          if (now === mark) await wait(1500);
          mark = now;
        } catch (failure) {
          if (stopped) return;
          failures += 1;
          const temporary = failure instanceof ApiFailure && (failure.status === 0 || failure.status >= 429);
          if (!temporary || failures > 4) {
            clearInterval(peek);
            return setError(failureMessage(failure));
          }
          await wait(2500 * failures);
        }
      }
    }
    void loop();
    return () => {
      stopped = true;
      clearInterval(peek);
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
  const percent = percentDone(job);

  let content;
  if (error) {
    content = (
      <StateMessage
        role="alert"
        title={t("Sambungannya putus")}
        action={
          <button
            type="button"
            className="eh-btn eh-btn-primary"
            onClick={() => {
              setError("");
              setRun((value) => value + 1);
            }}
          >
            {t("Lanjutkan")}
          </button>
        }
      >
        {t("{error} Pekerjaan yang sudah selesai tetap tersimpan.", { error })}
      </StateMessage>
    );
  } else if (job?.state === "ready" && job.resultAdventureId) {
    content = <Ready job={job} forTeacher={forTeacher} />;
  } else if (job?.state === "failed") {
    content = (
      <StateMessage
        role="alert"
        mood="encourage"
        title={t("Belum jadi")}
        action={
          <>
            {job.errorCode !== "SOURCE_TOO_THIN" ? (
              <button type="button" disabled={busy} className="eh-btn eh-btn-primary" onClick={() => void act("retry")}>
                {t("Coba lagi")}
              </button>
            ) : null}
            <Link href={back} className="eh-btn eh-btn-white">
              {t("Ganti materi")}
            </Link>
          </>
        }
      >
        {job.errorMessage ? t(job.errorMessage) : null}
      </StateMessage>
    );
  } else if (job?.state === "cancelled") {
    content = (
      <StateMessage title={t("Dibatalkan")} action={<Link href={back} className="eh-btn eh-btn-primary">{t("Bikin yang lain")}</Link>}>
        {t("Petualangan ini nggak jadi dibuat.")}
      </StateMessage>
    );
  } else {
    const topics = job?.topics ?? [];
    const writing = topics.findIndex((topic) => !topic.written);
    const stage = STAGES[Math.max(0, current)];
    content = (
      <div className="flex w-full flex-col items-center gap-5 md:gap-[26px]">
        <h1 className="eh-title text-center text-[clamp(40px,5.4vw,76px)] !leading-none">{t("Pulaumu lagi dibangun")}</h1>
        <div className="flex w-full max-w-[760px] items-end gap-2.5 md:gap-[22px]">
          <div className="w-[104px] flex-none md:w-[170px]">
            <Fox mood={current <= 0 ? "read" : current === 1 ? "explore" : "write"} />
          </div>
          <div className="min-w-0 flex-1 pb-3.5">
            <p aria-live="polite" className="mb-2.5 break-words text-[17px] font-black leading-snug md:text-[21px]">
              {stage.id === "content" && writing >= 0 ? t("Menulis pos {number}: {title}", { number: writing + 1, title: topics[writing].title }) : t(stage.label)}
            </p>
            <Meter label={t("Kemajuan penyusunan")} value={percent} max={100} tone="#FFD23F" track="#3A1794" className="!h-[30px] border-[5px] border-white" />
          </div>
          <span className="eh-title min-w-[2.1em] flex-none pb-2 text-right text-[32px] !leading-none md:text-[52px]">{percent}%</span>
        </div>
        <p className="text-center font-extrabold">{t("Biasanya 1 sampai 3 menit. Biarkan halaman ini terbuka.")}</p>
        <TopicIsles topics={topics.length ? topics : Array.from({ length: 4 }, () => ({ title: "", written: false }))} />
        <WaitingQuiz />
        <button type="button" disabled={busy || !job} onClick={() => void act("cancel")} className="min-h-11 cursor-pointer font-black underline underline-offset-4 disabled:opacity-60">
          {t("Batalkan")}
        </button>
      </div>
    );
    return <Night>{content}</Night>;
  }
  return <Night>{job?.state === "ready" && !error ? content : <Board className="w-full max-w-[560px]">{content}</Board>}</Night>;
}

function Night({ children }: { children: ReactNode }) {
  return (
    <PaperPage papers={["#FF4F8B", "#A43DF0", "#6C35F0"]} phase={0.9} ink="#FFFFFF" bare>
      <main className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col items-center justify-center px-[18px] py-8 md:px-10 md:py-14">{children}</main>
    </PaperPage>
  );
}
