"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import type {
  ActivityFeedbackItem,
  ActivityResultDTO,
  ActivitySessionDTO,
  LessonBlockDTO,
  PublicActivityItem,
  RewardsSummaryDTO,
  SubmittedAnswerDTO,
} from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useCountUp } from "@/hooks/eduhub/useCountUp";
import { api, failureMessage, newRequestId, useApi } from "./api";
import { readLocalPreferences } from "./client-api";
import { SaveCard } from "./guest";
import { useViewer } from "./Viewer";
import { RecoveryButton, recoveryText } from "./JourneyMapClient";
import { Reveal } from "./Reveal";
import { FocusSkeleton } from "./PanelLoading";
import { Fox, FormError, Meter, StateMessage, Waiting, type FoxMood } from "./ui";
import { Burst, Confetti } from "./Confetti";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg, type Translate } from "@/lib/i18n/translate";

/** Judul dari server memakai bahasa Indonesia untuk misi pemulihan dan tantangan akhir. */
function sessionTitle(t: Translate, title: string): string {
  const topic = title.split("Misi pemulihan: ")[1];
  return topic ? t("Misi pemulihan: {topicTitle}", { topicTitle: topic }) : t(title);
}

/** Isian murid untuk satu soal: ID pilihan, benar/salah, atau pasangan kiri ke kanan. */
type Draft = string | boolean | Record<string, string>;
type Drafts = Record<string, Draft>;

function toAnswer(item: PublicActivityItem, draft: Draft | undefined): SubmittedAnswerDTO | null {
  if (item.kind === "mcq") return typeof draft === "string" ? { itemId: item.id, optionId: draft } : null;
  if (item.kind === "true_false") return typeof draft === "boolean" ? { itemId: item.id, value: draft } : null;
  const pairs = Object.entries((draft as Record<string, string> | undefined) ?? {});
  return pairs.length === item.left.length
    ? { itemId: item.id, pairs: pairs.map(([leftId, rightId]) => ({ leftId, rightId })) }
    : null;
}

function chime() {
  if (!readLocalPreferences().soundEnabled) return;
  const audio = new AudioContext();
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0.12, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.45);
  gain.connect(audio.destination);
  [660, 990].forEach((frequency, index) => {
    const tone = audio.createOscillator();
    tone.frequency.value = frequency;
    tone.connect(gain);
    tone.start(audio.currentTime + index * 0.11);
    tone.stop(audio.currentTime + 0.45);
  });
  setTimeout(() => void audio.close(), 700);
}

const PAIR_TONES = ["#0369A1", "#8B530C", "#6346D9", "#167A4B", "#B52E47"];

function MatchingBoard({
  item,
  draft,
  locked,
  onChange,
}: {
  item: Extract<PublicActivityItem, { kind: "matching" }>;
  draft: Record<string, string>;
  locked: boolean;
  onChange: (draft: Record<string, string>) => void;
}) {
  const t = useT();
  const [active, setActive] = useState<string | null>(null);
  const cell = "eh-option !min-h-[66px] !px-3 !text-[17px] leading-tight";

  function pickLeft(id: string) {
    if (active === id) {
      setActive(null);
      return;
    }
    const rest = { ...draft };
    delete rest[id];
    onChange(rest);
    setActive(id);
  }
  function pickRight(id: string) {
    if (active === null) return;
    const rest = Object.fromEntries(Object.entries(draft).filter(([, right]) => right !== id));
    onChange({ ...rest, [active]: id });
    setActive(null);
  }
  const toneOf = (leftId: string) => PAIR_TONES[item.left.findIndex((left) => left.id === leftId) % PAIR_TONES.length];
  const badge = (leftId: string | undefined) =>
    leftId === undefined ? null : (
      <span className="grid h-7 w-7 flex-none place-items-center rounded-full text-base font-black text-white" style={{ background: toneOf(leftId) }}>
        {item.left.findIndex((left) => left.id === leftId) + 1}
      </span>
    );

  return (
    <div
      onKeyDown={(event) => {
        if (event.key === "Escape" && active !== null) {
          event.stopPropagation();
          setActive(null);
        }
      }}
    >
      <p role="status" aria-live="polite" className="mb-3 text-[#4A4C66]">
        {locked ? t("Pasanganmu:") : active === null ? t("Pilih satu di kiri dulu.") : t("Sekarang pilih pasangannya di kanan.")}
      </p>
      <div className="grid grid-cols-2 gap-3.5">
        <div role="group" aria-label={t("Kiri")} className="flex flex-col gap-3.5">
          {item.left.map((left) => (
            <button
              key={left.id}
              type="button"
              disabled={locked}
              aria-pressed={active === left.id}
              data-look={active === left.id ? "on" : undefined}
              onClick={() => pickLeft(left.id)}
              className={cell}
              style={draft[left.id] ? { borderColor: toneOf(left.id) } : undefined}
            >
              {draft[left.id] ? badge(left.id) : null}
              <span className="min-w-0 break-words">{left.text}</span>
            </button>
          ))}
        </div>
        <div role="group" aria-label={t("Kanan")} className="flex flex-col gap-3.5">
          {item.right.map((right) => {
            const owner = Object.keys(draft).find((leftId) => draft[leftId] === right.id);
            const ownerText = item.left.find((left) => left.id === owner)?.text;
            return (
              <button
                key={right.id}
                type="button"
                disabled={locked || active === null}
                onClick={() => pickRight(right.id)}
                className={cell}
                style={owner ? { borderColor: toneOf(owner) } : undefined}
              >
                {badge(owner)}
                <span className="min-w-0 break-words">{right.text}</span>
                {ownerText ? <span className="sr-only">{t(", dipasangkan dengan {ownerText}", { ownerText })}</span> : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function AnswerArea({
  item,
  draft,
  feedback,
  onChange,
}: {
  item: PublicActivityItem;
  draft: Draft | undefined;
  feedback?: ActivityFeedbackItem;
  onChange: (draft: Draft) => void;
}) {
  const t = useT();
  if (item.kind === "matching") {
    return <MatchingBoard item={item} draft={(draft as Record<string, string>) ?? {}} locked={Boolean(feedback)} onChange={onChange} />;
  }
  const options: { value: string | boolean; label: string }[] =
    item.kind === "mcq"
      ? item.options.map((option) => ({ value: option.id, label: option.text }))
      : [
          { value: true, label: t("Benar") },
          { value: false, label: t("Salah") },
        ];
  return (
    <div role="group" aria-label={t("Pilihan jawaban")} className="flex flex-col gap-3.5">
      {options.map((option) => {
        const on = draft === option.value;
        const right = feedback !== undefined && feedback !== null && t(feedback.correctAnswerDisplay) === t(option.label);
        const look = right ? "yes" : feedback && on ? "no" : on ? "on" : undefined;
        return (
          <button
            key={String(option.value)}
            type="button"
            disabled={Boolean(feedback)}
            aria-pressed={on}
            data-look={look}
            onClick={() => onChange(option.value)}
            className="eh-option justify-between"
          >
            <span className="min-w-0 break-words">{option.label}</span>
            {feedback && !feedback.correct && (right || on) ? (
              <span className="whitespace-nowrap text-base font-black">{right ? t("Jawaban tepat") : t("Pilihanmu")}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

const REPORT_REASONS = [
  { value: "wrong_answer", label: msg("Jawabannya salah") },
  { value: "confusing", label: msg("Soalnya membingungkan") },
  { value: "inappropriate", label: msg("Isinya nggak pantas") },
] as const;

function ReportItem({ contextId, itemId }: { contextId: string; itemId: string }) {
  const t = useT();
  const [state, setState] = useState<"closed" | "open" | "sending" | "sent">("closed");
  const [error, setError] = useState("");
  async function send(reason: string) {
    setState("sending");
    setError("");
    try {
      await api("/issues", { method: "POST", body: { contextId, itemId, reason } });
      setState("sent");
    } catch (failure) {
      setError(failureMessage(failure));
      setState("open");
    }
  }
  if (state === "sent") return <p role="status" className="text-base font-extrabold">{t("Makasih, laporanmu sudah masuk.")}</p>;
  if (state === "closed") {
    return (
      <button type="button" onClick={() => setState("open")} className="min-h-11 cursor-pointer text-base font-extrabold underline underline-offset-4">
        {t("Laporkan soal ini")}
      </button>
    );
  }
  return (
    <div role="group" aria-label={t("Alasan laporan")} className="mt-1 flex flex-wrap gap-2">
      {REPORT_REASONS.map((reason) => (
        <button
          key={reason.value}
          type="button"
          disabled={state === "sending"}
          onClick={() => void send(reason.value)}
          className="min-h-11 cursor-pointer rounded-full border-2 border-current bg-white px-4 text-base font-extrabold"
        >
          {t(reason.label)}
        </button>
      ))}
      <FormError>{error}</FormError>
    </div>
  );
}

function Lesson({ block, index }: { block: LessonBlockDTO; index: number }) {
  const t = useT();
  const heading = { paragraph: t("Baca dulu, yuk"), example: t("Contohnya begini"), callout: t("Yang perlu diingat") }[block.kind];
  return (
    <div className="flex items-start gap-3.5 sm:gap-5">
      <div className="hidden w-[118px] flex-none sm:block">
        <Fox mood={block.kind === "example" ? "encourage" : index ? "thinking" : "idle"} />
      </div>
      <div
        className={cn(
          "min-w-0 flex-1 rounded-[26px] border-[2.5px] border-[#24243A] px-6 py-6 md:px-8",
          block.kind === "example" ? "bg-[#E5F8EB]" : block.kind === "callout" ? "bg-[#FFF1D8]" : "bg-white"
        )}
      >
        <h1 className="eh-title text-[clamp(24px,3.4vw,30px)]">{heading}</h1>
        <p className="mt-3 whitespace-pre-line text-[19px] leading-[1.65]">{block.text}</p>
        {block.sourceRefs.length ? <p className="mt-4 text-base text-[#4A4C66]">{t("Sumber: {list}", { list: block.sourceRefs.map((ref) => t(ref)).join(", ") })}</p> : null}
      </div>
    </div>
  );
}

function Result({
  session,
  result,
  mapHref,
  onRepeat,
}: {
  session: ActivitySessionDTO;
  result: ActivityResultDTO;
  mapHref: string;
  onRepeat: () => void;
}) {
  const t = useT();
  const { data: rewards } = useApi<RewardsSummaryDTO>("/me/rewards");
  const xp = useCountUp(result.xpAwarded);
  const guest = useViewer() === "guest";
  const review = session.kind === "CHALLENGE" ? result.feedback : [];
  const ratio = result.scoreDen === 0 ? 1 : result.scoreNum / result.scoreDen;
  const good = ratio >= 0.6;
  const stars = ratio >= 1 ? 3 : good ? 2 : 1;
  const facts = [
    { label: t("XP"), value: `+${xp}`, tone: "text-[#8B530C]" },
    ...(result.scoreDen > 0 ? [{ label: t("tepat"), value: `${result.scoreNum}/${result.scoreDen}`, tone: "text-[#167A4B]" }] : []),
    ...(rewards ? [{ label: t("hari belajar"), value: String(rewards.currentStreakDays), tone: "text-[#B52E47]" }] : []),
  ];
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-[#6346D9] px-5 py-9 text-white">
      <Image src="/eduhub/finish-sky.svg" alt="" width={1280} height={820} unoptimized className="absolute inset-0 h-full w-full" />
      <div data-scene className="relative flex w-full max-w-[640px] flex-col items-center gap-[18px] text-center">
        <Reveal from="still" className="flex items-end gap-1.5">
          <span className="sr-only">{t("{stars} dari 3 bintang", { stars })}</span>
          {[62, 80, 62].map((size, index) => (
            <svg
              key={index}
              aria-hidden="true"
              width={size}
              height={size}
              viewBox="0 0 24 24"
              fill={index < stars ? "#F8B83E" : "#4830A9"}
              stroke="#24243A"
              strokeWidth="1.6"
              strokeLinejoin="round"
              className="eh-part"
              style={{ animationDelay: `${0.9 + index * 0.26}s` }}
            >
              <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.4l6.6-.9z" />
            </svg>
          ))}
        </Reveal>
        <div className="relative w-[min(210px,48vw)]">
          {good ? <Burst /> : null}
          <Reveal from="drop" delay={0.15}>
            <div className="eh-hop">
              <Fox mood={good ? "celebrate" : "encourage"} />
            </div>
          </Reveal>
        </div>
        <Reveal delay={0.4}>
          <h1 className="eh-title text-[clamp(44px,8vw,68px)] !leading-none">
            {result.adventureCompleted ? t("Petualangan selesai!") : good ? t("Pos selesai!") : t("Selesai, keren sudah nyoba")}
          </h1>
        </Reveal>
        <Reveal delay={0.5} className="max-w-[24em] text-[20px]">
          <p>{sessionTitle(t, session.title)}</p>
          {result.xpAwarded === 0 ? <p className="mt-1 text-[17px] text-[#E2DBFF]">{t("XP cuma didapat waktu pertama kali selesai. Mengulang tetap bagus buat ingatanmu.")}</p> : null}
        </Reveal>
        <Reveal delay={0.62} className="mt-1.5 w-full">
          <dl className="flex w-full divide-x-[2.5px] divide-[#ECEDF5] rounded-3xl border-[2.5px] border-[#24243A] bg-white text-[#24243A] shadow-[0_6px_0_#24243A]">
            {facts.map((fact) => (
              <div key={fact.label} className="flex min-w-0 flex-1 flex-col-reverse px-2 py-[18px]">
                <dt className="text-[#4A4C66]">{fact.label}</dt>
                <dd className={cn("eh-title text-[clamp(26px,7.5vw,38px)] !leading-none", fact.tone)}>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        {result.recommendation ? (
          <Reveal delay={0.7} className="w-full">
            <section className="flex w-full flex-col items-stretch gap-3 rounded-3xl border-[2.5px] border-[#24243A] bg-[#FFC94D] p-5 text-left text-[#24243A]">
              <h2 className="eh-title text-2xl">{t("Misi pemulihan: {topicTitle}", { topicTitle: result.recommendation.topicTitle })}</h2>
              <p>{recoveryText(t, result.recommendation)}</p>
              <RecoveryButton contextId={session.contextId} topicId={result.recommendation.topicId} />
            </section>
          </Reveal>
        ) : null}
        <Reveal delay={0.74} className="flex w-full flex-wrap gap-4 pt-2.5">
          <Link href={mapHref} className="eh-btn eh-btn-gold eh-btn-lg flex-[1_1_240px]">
            {t("Kembali ke peta")}
          </Link>
          {session.kind === "RECOVERY" ? null : (
            <button type="button" onClick={onRepeat} className="eh-btn eh-btn-white eh-btn-lg flex-[1_1_200px]">
              {session.kind === "LESSON" ? t("Baca lagi") : t("Ulangi latihan")}
            </button>
          )}
        </Reveal>
        {guest ? (
          <SaveCard title={t("Simpan hasilmu?")} next={mapHref} className="mt-2 w-full">
            {t("Kamu belum punya akun. Masuk biar XP dan petamu nggak hilang.")}
          </SaveCard>
        ) : null}
        {review.length ? (
          <section className="mt-6 w-full rounded-3xl border-[2.5px] border-[#24243A] bg-white p-5 text-left text-[#24243A]">
            <h2 className="eh-title mb-3 text-[27px]">{t("Pembahasan")}</h2>
            <ol className="flex flex-col gap-3">
              {review.map((feedback, index) => (
                <li key={feedback.itemId} className={cn("rounded-3xl px-5 py-4", feedback.correct ? "bg-[#E5F8EB]" : "bg-[#FFE8EC]")}>
                  <p className="font-black">
                    {index + 1}. {session.items.find((item) => item.id === feedback.itemId)?.prompt}
                  </p>
                  <p className={cn("font-extrabold", feedback.correct ? "text-[#0F5A37]" : "text-[#96203A]")}>
                    {feedback.correct ? t("Tepat.") : t("Jawaban yang tepat: {correctAnswerDisplay}", { correctAnswerDisplay: t(feedback.correctAnswerDisplay) })}
                  </p>
                  <p>{feedback.explanation}</p>
                  <ReportItem contextId={session.contextId} itemId={feedback.itemId} />
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>
    </main>
  );
}

function Player({ session, mapHref, onRepeat }: { session: ActivitySessionDTO; mapHref: string; onRepeat: () => void }) {
  const t = useT();
  const lessonCount = session.lessonBlocks.length;
  const total = lessonCount + session.items.length;
  const [checked, setChecked] = useState<Record<string, ActivityFeedbackItem>>(() =>
    Object.fromEntries(session.checked.map((feedback) => [feedback.itemId, feedback]))
  );
  // Lanjut dari soal pertama yang belum dijawab bila sesi ini pernah ditinggal.
  const [step, setStep] = useState(() => {
    if (!session.checked.length) return 0;
    const next = session.items.findIndex((item) => !session.checked.some((feedback) => feedback.itemId === item.id));
    return next === -1 ? total - 1 : lessonCount + next;
  });
  const [drafts, setDrafts] = useState<Drafts>({});
  const [result, setResult] = useState<ActivityResultDTO | null>(session.result);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submitId = useRef("");
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    topRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  if (result) return <Result session={session} result={result} mapHref={mapHref} onRepeat={onRepeat} />;

  const item = step >= lessonCount ? session.items[step - lessonCount] : undefined;
  const feedback = item ? checked[item.id] : undefined;
  const answer = item ? toAnswer(item, drafts[item.id]) : null;
  const last = step === total - 1;
  const mood: FoxMood = feedback ? (feedback.correct ? "celebrate" : "encourage") : "thinking";

  async function guard(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  const submit = () =>
    guard(async () => {
      submitId.current ||= newRequestId();
      const answers = session.items
        .filter((entry) => !checked[entry.id])
        .flatMap((entry) => toAnswer(entry, drafts[entry.id]) ?? []);
      setResult(
        await api<ActivityResultDTO>(`/activities/${session.sessionId}/submit`, {
          method: "POST",
          body: { answers, requestId: submitId.current },
        })
      );
    });

  const check = () =>
    guard(async () => {
      if (!item || !answer) return;
      const next = await api<ActivityFeedbackItem>(`/activities/${session.sessionId}/check`, { method: "POST", body: { answer } });
      if (next.correct) chime();
      setChecked((all) => ({ ...all, [item.id]: next }));
    });

  const advance = () => (last ? void submit() : setStep(step + 1));
  const position = step + (feedback || (!item && last) ? 1 : 0);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-white">
        <div className="mx-auto flex w-full max-w-[980px] items-center gap-4 px-5 pb-2 pt-6 short:pt-3">
        <Link href={mapHref} aria-label={t("Kembali ke peta")} className="grid h-12 w-12 flex-none place-items-center rounded-[14px] text-[#5A5D75]">
          <X aria-hidden="true" className="h-7 w-7" strokeWidth={3.4} />
        </Link>
        <Meter label={t("Kemajuan {title}", { title: sessionTitle(t, session.title) })} value={position} max={total} className="!h-5 flex-1" />
        <span className="min-w-12 text-right font-black">
          {step + 1} / {total}
        </span>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-5 pb-9 pt-5">
        <div key={step} ref={topRef} tabIndex={-1} className="eh-enter flex flex-col gap-6 outline-none">
          {item ? (
            <>
              <div className="flex items-end gap-3.5">
                <div className="relative w-[clamp(84px,22vw,128px)] flex-none">
                  <Fox mood={mood} />
                  {feedback?.correct ? <Confetti /> : null}
                </div>
                <div className="relative mb-6 min-w-0 flex-1 rounded-[22px] border-[2.5px] border-[#24243A] px-[22px] py-[18px]">
                  <span aria-hidden="true" className="absolute -left-[11px] bottom-[26px] h-[18px] w-[18px] rotate-45 border-b-[2.5px] border-l-[2.5px] border-[#24243A] bg-white" />
                  <h1 className="eh-title !leading-[1.2] text-[clamp(21px,3.2vw,28px)]">{item.prompt}</h1>
                </div>
              </div>
              <AnswerArea
                key={item.id}
                item={item}
                draft={drafts[item.id]}
                feedback={feedback}
                onChange={(draft) => setDrafts((all) => ({ ...all, [item.id]: draft }))}
              />
            </>
          ) : (
            <Lesson block={session.lessonBlocks[step]} index={step} />
          )}
        </div>
      </main>
      <footer className="sticky bottom-0 z-10 overflow-hidden border-t-[2.5px] border-[#DADBEA] bg-white">
        <div aria-live="polite">
          {feedback && item ? (
            <div className="eh-sheet" style={{ background: feedback.correct ? "#E5F8EB" : "#FFE8EC", color: feedback.correct ? "#0F5A37" : "#96203A" }}>
              <div className="mx-auto max-h-[46dvh] max-w-[720px] overflow-y-auto px-5 pb-2 pt-5">
                <h2 className="eh-title text-[26px]">
                  {feedback.correct ? t("Tepat!") : feedback.scoreFraction > 0 ? t("Sebagian sudah tepat") : t("Belum tepat")}
                </h2>
                {!feedback.correct ? <p className="font-black">{t("Jawaban yang tepat: {correctAnswerDisplay}", { correctAnswerDisplay: t(feedback.correctAnswerDisplay) })}</p> : null}
                <p className="mt-1">
                  {feedback.explanation}
                  {feedback.sourceRefs.length ? t(" (Sumber: {list})", { list: feedback.sourceRefs.map((ref) => t(ref)).join(", ") }) : ""}
                </p>
                <ReportItem key={item.id} contextId={session.contextId} itemId={item.id} />
              </div>
            </div>
          ) : null}
        </div>
        <div
          className="mx-auto w-full"
          style={feedback ? { background: feedback.correct ? "#E5F8EB" : "#FFE8EC" } : undefined}
        >
          <div className="mx-auto flex max-w-[720px] flex-wrap items-center justify-end gap-3 px-5 pb-6 pt-4">
            <FormError>{error}</FormError>
            {step > 0 && !session.instantFeedback ? (
              <button type="button" onClick={() => setStep(step - 1)} disabled={busy} className="eh-btn eh-btn-white">
                {t("Balik")}
              </button>
            ) : null}
            {item && session.instantFeedback && !feedback ? (
              <button type="button" onClick={() => void check()} disabled={!answer || busy} className="eh-btn eh-btn-primary eh-btn-lg flex-1 sm:max-w-[240px]">
                {t("Periksa")}
              </button>
            ) : (
              <button
                type="button"
                onClick={advance}
                disabled={busy || Boolean(item && !feedback && !answer)}
                className={cn(
                  "eh-btn eh-btn-lg flex-1 sm:max-w-[240px]",
                  feedback ? (feedback.correct ? "eh-btn-success" : "eh-btn-danger") : "eh-btn-primary"
                )}
              >
                {busy ? t("Menyimpan") : last ? (session.kind === "CHALLENGE" ? t("Kumpulkan") : t("Selesai")) : t("Lanjut")}
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

export function ActivityPlayer({
  contextId,
  nodeId,
  recoveryId,
}: {
  contextId: string;
  nodeId: string;
  recoveryId?: string;
}) {
  const t = useT();
  const [session, setSession] = useState<ActivitySessionDTO | null>(null);
  const [error, setError] = useState("");
  const started = useRef(false);
  const mapHref = `/learn/adventures/${contextId}`;

  const start = useCallback(async () => {
    try {
      const { sessionId } = await api<{ sessionId: string }>(`/learning-contexts/${contextId}/sessions`, {
        method: "POST",
        body: { ...(recoveryId === undefined ? { nodeId } : { recoveryId }), requestId: newRequestId() },
      });
      setSession(await api<ActivitySessionDTO>(`/activities/${sessionId}`));
    } catch (failure) {
      setError(failureMessage(failure));
    }
  }, [contextId, nodeId, recoveryId]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void start();
  }, [start]);

  if (session) {
    const repeat = () => {
      setSession(null);
      void start();
    };
    return <Player key={session.sessionId} session={session} mapHref={mapHref} onRepeat={repeat} />;
  }
  return (
    <main className="grid min-h-dvh place-items-center">
      {error ? (
        <StateMessage
          role="alert"
          title={t("Belum bisa dibuka")}
          action={
            <>
              <button
                type="button"
                className="eh-btn eh-btn-primary"
                onClick={() => {
                  setError("");
                  void start();
                }}
              >
                {t("Coba lagi")}
              </button>
              <Link href={mapHref} className="eh-btn eh-btn-white">
                {t("Ke peta")}
              </Link>
            </>
          }
        >
          {error}
        </StateMessage>
      ) : (
        <Waiting label={t("Menyiapkan aktivitas")} className="w-full self-stretch">
          <FocusSkeleton />
        </Waiting>
      )}
    </main>
  );
}
