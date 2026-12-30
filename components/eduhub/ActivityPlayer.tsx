"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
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
import { FocusSkeleton } from "./PanelLoading";
import { Fox, FormError, Meter, StateMessage, Waiting, type FoxMood } from "./ui";
import { Confetti } from "./Confetti";
import { Board } from "@/components/kertas/kit";
import { PaperPage } from "@/components/kertas/PaperPage";
import { Cut, Diorama, Prop, seeded } from "@/components/kertas/parts";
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

const PAIR_TONES = ["#0369A1", "#8A5200", "#5B2BE0", "#167A4B", "#B3213F"];
const KEY_TONES = ["#FFD23F", "#8FD0FF", "#FF9BC0", "#C9BEFF", "#9FEFC0"];
const PAPERS = ["#0FA3B1", "#14C4B4", "#2BE0BE"] as const;
const PARTY = ["#FF4F6D", "#FF8A2B", "#FFC531"] as const;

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
  const cell = "k-answer !min-h-[72px] !gap-2.5 !px-3.5 !text-[17px]";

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
      <p role="status" aria-live="polite" className="mb-3 text-lg font-black">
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
              data-s={active === left.id ? "pilih" : undefined}
              onClick={() => pickLeft(left.id)}
              className={cell}
              style={draft[left.id] ? { outline: `4px solid ${toneOf(left.id)}` } : undefined}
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
                style={owner ? { outline: `4px solid ${toneOf(owner)}` } : undefined}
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
    <div role="group" aria-label={t("Pilihan jawaban")} className="k-answers grid gap-3.5 sm:grid-cols-2 md:gap-5">
      {options.map((option, index) => {
        const on = draft === option.value;
        const right = feedback !== undefined && feedback !== null && t(feedback.correctAnswerDisplay) === t(option.label);
        const look = right ? "ya" : feedback && on ? "no" : on ? "pilih" : undefined;
        return (
          <button
            key={String(option.value)}
            type="button"
            disabled={Boolean(feedback)}
            aria-pressed={on}
            data-s={look}
            onClick={() => onChange(option.value)}
            className="k-answer"
          >
            <span aria-hidden="true" className="k-answer-key" style={{ "--w": KEY_TONES[index % KEY_TONES.length] }}>
              {item.kind === "mcq" ? "ABCDE"[index] : option.label.charAt(0)}
            </span>
            <span className="min-w-0 flex-1 break-words">{option.label}</span>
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
          className="min-h-11 cursor-pointer rounded-full bg-white px-4 text-base font-black shadow-[0_4px_0_rgb(36_20_63/.2)]"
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
    <div className="flex items-end gap-6">
      <div className="hidden w-[190px] flex-none md:block">
        <Fox mood={block.kind === "example" ? "teach" : index ? "write" : "read"} />
      </div>
      <Board tone={block.kind === "example" ? "#DFF8E8" : block.kind === "callout" ? "#FFF0C2" : undefined} className="min-w-0 flex-1 md:!rounded-[34px_34px_34px_8px] md:!px-10 md:!py-8">
        <h1 className="eh-title text-[clamp(26px,3vw,36px)]">{heading}</h1>
        <p className="mt-3 whitespace-pre-line break-words text-[19px] leading-[1.65]">{block.text}</p>
        {block.sourceRefs.length ? <p className="mt-4 text-base">{t("Sumber: {list}", { list: block.sourceRefs.map((ref) => t(ref)).join(", ") })}</p> : null}
      </Board>
    </div>
  );
}

const CONFETTI = ["#FF4F8B", "#2BE0BE", "#6C35F0", "#45B4FF", "#FFFFFF"];

/** Kertas warna yang jatuh terus di layar selesai. */
function Falling() {
  const random = seeded(3);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 26 }, (_, index) => (
        <span
          key={index}
          className={cn("k-fall", index > 13 && "max-md:hidden")}
          style={{
            left: `${Math.round(random() * 96 + 2)}%`,
            width: 10 + (index % 3) * 4,
            height: 10 + (index % 4) * 4,
            background: CONFETTI[index % CONFETTI.length],
            animationDelay: `-${(random() * 6).toFixed(1)}s`,
            animationDuration: `${(5 + random() * 3).toFixed(1)}s`,
          }}
        />
      ))}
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
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Halaman latihan bisa saja sedang tergulir ke bawah, jadi mulai lagi dari atas sebelum digambar.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    titleRef.current?.focus({ preventScroll: true });
  }, []);
  const review = session.kind === "CHALLENGE" ? result.feedback : [];
  const ratio = result.scoreDen === 0 ? 1 : result.scoreNum / result.scoreDen;
  const good = ratio >= 0.6;
  const stars = ratio >= 1 ? 3 : good ? 2 : 1;
  const recovery = session.kind === "RECOVERY";
  const next = result.recommendation;
  const facts = [
    { label: t("XP"), value: `+${xp}`, tone: "#8A5200" },
    ...(result.scoreDen > 0 ? [{ label: t("tepat"), value: t("{completedNodes} dari {totalRequiredNodes}", { completedNodes: result.scoreNum, totalRequiredNodes: result.scoreDen }), tone: "#167A4B" }] : []),
    { label: t("hari belajar"), value: rewards ? String(rewards.currentStreakDays) : "...", tone: "#B3213F" },
  ];
  return (
    <PaperPage papers={PARTY} phase={2.6} bare>
      <Falling />
      <main className="relative mx-auto grid w-full max-w-[1320px] flex-1 items-center gap-x-10 gap-y-6 px-5 pb-10 md:px-[5%] lg:grid-cols-2">
        <div className="flex flex-col items-center lg:order-2">
          <div role="img" aria-label={t("{stars} dari 3 bintang", { stars })} className="flex items-start justify-center gap-2 lg:gap-6">
            {["mt-6 w-[74px] lg:w-[118px]", "w-[100px] lg:w-[166px]", "mt-6 w-[74px] lg:w-[118px]"].map((look, index) => (
              <div key={index} className={cn("k-rise flex flex-col items-center", look)} style={{ "--d": `${300 + index * 170}ms` }}>
                <span className="h-[44px] w-1 bg-white lg:h-[84px]" />
                <div className={index < stars ? "k-hop w-full" : "w-full"} style={{ animationDelay: `-${index * 0.4}s` }}>
                  <Cut name="bintangB" width="100%" style={index < stars ? undefined : { filter: "grayscale(1) opacity(.45)" }} />
                </div>
              </div>
            ))}
          </div>
          <div className="w-[min(330px,80vw)] lg:w-[min(560px,40vw)] short:lg:w-[min(420px,34vw)]">
            <Diorama width="100%" ratio="1 / .92">
              <Prop name="pulauH" size={100} x={50} bottom={0} z={-50} />
              <Prop name="pohon1" size={20} x={18} bottom={44} z={-30} delay={200} />
              <Prop name="cemara1" size={17} x={82} bottom={45} z={-30} delay={300} />
              <Prop name={good ? "r_joget" : "r_ajar"} size={42} x={50} bottom={36} z={30} delay={420} />
              <Prop name="jamur" size={12} x={86} bottom={38} z={50} delay={520} />
              <Prop name="bendera" size={13} x={14} bottom={38} z={50} delay={600} />
            </Diorama>
          </div>
        </div>

        <div className="flex min-w-0 flex-col items-center gap-5 text-center lg:items-start lg:text-left">
          <div>
            <h1 ref={titleRef} tabIndex={-1} className="eh-title text-[clamp(44px,6.6vw,100px)] !leading-[.95] outline-none">
              {result.adventureCompleted ? t("Petualangan selesai!") : !good ? t("Selesai, keren sudah nyoba") : recovery ? t("Misi beres!") : t("Pos selesai!")}
            </h1>
            <p className="mt-3 break-words text-[clamp(19px,1.7vw,24px)] font-extrabold leading-snug">{recovery ? sessionTitle(t, session.title).replace(/^[^:]+:\s*/, "") : sessionTitle(t, session.title)}</p>
          </div>
          <dl data-board="1" className="k-card flex w-full max-w-[600px] items-center !px-3 py-[22px]">
            {facts.map((fact, index) => (
              <div key={fact.label} className={cn("flex min-w-0 flex-1 flex-col items-center text-center", index && "border-l-[3px] border-[#EFE8D6]")}>
                <dt className="order-2 text-base font-black leading-tight">{fact.label}</dt>
                <dd className="eh-title order-1 text-[clamp(26px,3.4vw,46px)] !leading-none" style={{ color: fact.tone }}>
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
          {result.xpAwarded === 0 ? <p className="text-[17px] font-extrabold">{t("XP cuma didapat waktu pertama kali selesai. Mengulang tetap bagus buat ingatanmu.")}</p> : null}
          <div className="flex w-full flex-wrap items-center justify-center gap-3.5 lg:justify-start">
            <Link href={mapHref} className="eh-btn eh-btn-primary eh-btn-lg max-sm:w-full">
              {t("Kembali ke peta")}
            </Link>
            {recovery ? null : (
              <button type="button" onClick={onRepeat} className="eh-btn eh-btn-white eh-btn-lg max-sm:w-full">
                {session.kind === "LESSON" ? t("Baca lagi") : t("Ulangi latihan")}
              </button>
            )}
          </div>
          {next ? (
            <Board className="flex w-full max-w-[600px] flex-wrap items-center gap-x-5 gap-y-3 text-left">
              <Cut name="sobek" width={84} />
              <div className="min-w-0 flex-[1_1_220px]">
                <h2 className="eh-title text-[23px]">{recovery ? t("Mau satu soal lagi?") : t("Ada misi pemulihan")}</h2>
                <p className="mt-0.5 leading-snug">
                  {!recovery ? recoveryText(t, next) : good ? t("Yang ini udah tepat. Coba satu lagi biar {topicTitle} makin lancar.", { topicTitle: next.topicTitle }) : t("Nggak apa-apa. Masih ada soal lain buat melatih {topicTitle}.", { topicTitle: next.topicTitle })}
                </p>
              </div>
              <RecoveryButton contextId={session.contextId} topicId={next.topicId} className="w-full" />
            </Board>
          ) : null}
          {guest ? (
            <SaveCard title={t("Simpan hasilmu?")} next={mapHref} className="w-full max-w-[600px]">
              {t("Kamu belum punya akun. Masuk biar XP dan petamu nggak hilang.")}
            </SaveCard>
          ) : null}
        </div>

        {review.length ? (
          <Board className="order-3 w-full text-left lg:col-span-2">
            <h2 className="eh-title mb-3 text-[32px]">{t("Pembahasan")}</h2>
            <ol className="flex flex-col gap-3">
              {review.map((feedback, index) => (
                <li key={feedback.itemId} className="rounded-[20px] px-5 py-4" style={{ background: feedback.correct ? "#DFF8E8" : "#FFE1E6" }}>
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
          </Board>
        ) : null}
      </main>
    </PaperPage>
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
  const mood: FoxMood = feedback ? (feedback.correct ? "celebrate" : "write") : "teach";
  const ground = feedback ? (feedback.correct ? "#9FEFC0" : "#FFC2CD") : "#0FA3B1";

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
    <PaperPage papers={PAPERS} phase={1.2} bare>
      <header className="sticky top-0 z-10 flex items-center gap-3 px-4 pt-4 md:gap-6 md:px-[60px] md:pt-[30px] short:md:pt-3">
        <Link href={mapHref} aria-label={t("Kembali ke peta")} className="k-stat !px-5">
          {t("Keluar")}
        </Link>
        <Meter label={t("Kemajuan {title}", { title: sessionTitle(t, session.title) })} value={position} max={total} tone="#FFD23F" track="#0B7F86" className="!h-6 flex-1 border-4 border-white" />
        <span className="k-stat whitespace-nowrap !px-[18px]">{t("{completedNodes} dari {totalRequiredNodes}", { completedNodes: step + 1, totalRequiredNodes: total })}</span>
      </header>
      <main className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col justify-center px-[18px] pb-8 pt-6 md:px-10 md:pb-12 md:pt-10 short:md:py-5">
        <div key={step} ref={topRef} tabIndex={-1} className="eh-enter flex flex-col gap-[18px] outline-none md:gap-[30px]">
          {item ? (
            <>
              <div className="flex items-end gap-1.5 md:gap-[26px]">
                <div className="relative w-[104px] flex-none md:w-[210px] short:md:w-[140px]">
                  <Fox mood={mood} />
                  {feedback?.correct ? <Confetti /> : null}
                </div>
                <div data-board="1" className="k-card min-w-0 flex-1 !rounded-[26px_26px_26px_8px] p-[18px] md:!rounded-[34px_34px_34px_8px] md:px-[38px] md:py-[30px]">
                  <span className="font-black leading-snug text-[#0A6F72]">{sessionTitle(t, session.title)}</span>
                  <h1 className="eh-title mt-1.5 break-words text-[clamp(22px,2.5vw,36px)] !leading-[1.16]">{item.prompt}</h1>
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
      <footer className="sticky bottom-0 z-10 border-t-[7px] border-white transition-colors" style={{ background: ground }}>
        <div className="mx-auto flex max-w-[1080px] flex-col gap-x-8 gap-y-3 px-[18px] pb-5 pt-4 md:flex-row md:items-center md:justify-between md:px-10 md:pb-7 md:pt-6 short:md:py-3">
          <div aria-live="polite" className="min-w-0 flex-1">
            {feedback && item ? (
              <div className="eh-enter max-h-[38dvh] overflow-y-auto text-lg font-extrabold leading-snug">
                <h2 className="eh-title text-[26px] md:text-[32px]">
                  {feedback.correct ? t("Tepat!") : feedback.scoreFraction > 0 ? t("Sebagian sudah tepat") : t("Belum tepat, nggak apa-apa")}
                </h2>
                {!feedback.correct ? <p className="font-black">{t("Jawaban yang tepat: {correctAnswerDisplay}", { correctAnswerDisplay: t(feedback.correctAnswerDisplay) })}</p> : null}
                <p className="mt-1">
                  {feedback.explanation}
                  {feedback.sourceRefs.length ? t(" (Sumber: {list})", { list: feedback.sourceRefs.map((ref) => t(ref)).join(", ") }) : ""}
                </p>
                <ReportItem key={item.id} contextId={session.contextId} itemId={item.id} />
              </div>
            ) : null}
            {error ? (
              <div className="w-fit rounded-2xl bg-white px-4 py-2">
                <FormError>{error}</FormError>
              </div>
            ) : null}
          </div>
          <div className="flex flex-none gap-3">
            {step > 0 && !session.instantFeedback ? (
              <button type="button" onClick={() => setStep(step - 1)} disabled={busy} className="eh-btn eh-btn-white eh-btn-lg">
                {t("Balik")}
              </button>
            ) : null}
            {item && session.instantFeedback && !feedback ? (
              <button type="button" onClick={() => void check()} disabled={!answer || busy} className="eh-btn eh-btn-primary eh-btn-lg flex-1 md:min-w-[210px]">
                {busy ? t("Memeriksa") : t("Periksa")}
              </button>
            ) : (
              <button type="button" onClick={advance} disabled={busy || Boolean(item && !feedback && !answer)} className="eh-btn eh-btn-primary eh-btn-lg flex-1 md:min-w-[210px]">
                {busy ? t("Menyimpan") : last ? (session.kind === "CHALLENGE" ? t("Kumpulkan") : t("Selesai")) : t("Lanjut")}
              </button>
            )}
          </div>
        </div>
      </footer>
    </PaperPage>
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
      setSession(
        await api<ActivitySessionDTO>(`/learning-contexts/${contextId}/sessions`, {
          method: "POST",
          body: { ...(recoveryId === undefined ? { nodeId } : { recoveryId }), requestId: newRequestId() },
        })
      );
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
    <PaperPage papers={PAPERS} phase={1.2} bare>
      {error ? (
        <main className="grid flex-1 place-items-center p-[18px]">
        <Board>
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
        </Board>
        </main>
      ) : (
        <Waiting label={t("Menyiapkan aktivitas")} className="flex flex-1 flex-col">
          <FocusSkeleton />
        </Waiting>
      )}
    </PaperPage>
  );
}
