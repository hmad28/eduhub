"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, ChevronLeft, Flag, List, Map as MapIcon, Play, RotateCcw, Star } from "lucide-react";
import type {
  AdventureThemeId,
  JourneyMapDTO,
  JourneyMapNodeDTO,
  RecoveryRecommendationDTO,
  RewardsSummaryDTO,
  TopicEvidenceStatus,
} from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, newRequestId, useApi } from "./api";
import { Art, Cloud, Fox, FormError, Loaded, Meter, Segmented } from "./ui";
import { MapSkeleton } from "./PanelLoading";
import { thisWeek } from "@/lib/this-week";
import { RewardPills } from "./RewardPill";
import { Reveal } from "./Reveal";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg, type Translate } from "@/lib/i18n/translate";
import { localeTag } from "@/lib/i18n/dates";

const ISLES: AdventureThemeId[] = ["emerald", "amber", "indigo", "sky"];
const KIND_LABEL = { LESSON: msg("Pelajaran"), PRACTICE: msg("Latihan"), CHALLENGE: msg("Tantangan"), RECOVERY: msg("Pemulihan") } as const;
const XP = { LESSON: 5, PRACTICE: 10, CHALLENGE: 25, RECOVERY: 10 } as const;
const STATE_LABEL = {
  completed: msg("selesai"),
  recommended: msg("berikutnya"),
  available: msg("terbuka"),
  review_suggested: msg("disarankan diulang"),
} as const;
const EVIDENCE: Record<TopicEvidenceStatus, { label: string; tone: string }> = {
  not_assessed: { label: msg("Belum ada latihan"), tone: "#5A5D75" },
  early_evidence: { label: msg("Baru sedikit jawaban"), tone: "#5A5D75" },
  review_recommended: { label: msg("Coba ulang lagi"), tone: "#96203A" },
  developing: { label: msg("Mulai paham"), tone: "#8B530C" },
  doing_well: { label: msg("Sudah lancar"), tone: "#167A4B" },
};

const isDone = (node: JourneyMapNodeDTO) => node.completedAt !== null;

function NodeIcon({ node }: { node: JourneyMapNodeDTO }) {
  const props = { "aria-hidden": true, className: "h-8 w-8", strokeWidth: 3.2 } as const;
  if (node.visualState === "review_suggested") return <RotateCcw {...props} />;
  if (isDone(node)) return <Check {...props} />;
  if (node.kind === "LESSON") return <BookOpen {...props} />;
  if (node.kind === "CHALLENGE") return <Flag {...props} />;
  return node.visualState === "recommended" ? <Play {...props} /> : <Star {...props} />;
}

function describe(t: Translate, node: JourneyMapNodeDTO): string {
  if (node.visualState === "review_suggested") return t("Beberapa jawabanmu masih meleset. Mau coba ulang?");
  if (isDone(node)) return t("Sudah selesai. Bisa diulang kapan saja.");
  const body = node.kind === "LESSON" ? t("{lessonBlockCount} bacaan singkat", { lessonBlockCount: node.lessonBlockCount }) : t("{itemCount} soal", { itemCount: node.itemCount });
  return `${body}. +${XP[node.kind]} XP`;
}

function NodeCard({ node, playHref, arrow }: { node: JourneyMapNodeDTO; playHref: string; arrow: string }) {
  const t = useT();
  const done = isDone(node);
  return (
    <div
      id={`node-card-${node.nodeId}`}
      role="region"
      aria-label={t(node.title)}
      className="eh-pop relative z-[3] mx-auto mt-3 flex max-w-[400px] flex-col gap-1.5 rounded-[22px] border-[2.5px] border-[#24243A] bg-white px-[22px] pb-6 pt-5"
    >
      <span aria-hidden="true" className="absolute -top-[11px] h-[18px] w-[18px] -translate-x-1/2 rotate-45 border-l-[2.5px] border-t-[2.5px] border-[#24243A] bg-white" style={{ left: arrow }} />
      <h3 className="eh-title text-[23px]">{t(node.title)}</h3>
      <p className="text-[#4A4C66]">{describe(t, node)}</p>
      <Link href={playHref} className={cn("eh-btn mt-2.5", done ? "eh-btn-white" : "eh-btn-primary")}>
        {done ? t("Ulangi") : t("Mulai")}
      </Link>
    </div>
  );
}

/** Letak panah kartu, supaya menunjuk ke tombol yang dibuka. */
function arrowAt(island: { nodes: JourneyMapNodeDTO[] }, node: JourneyMapNodeDTO, side: "kiri" | "kanan" | "tengah"): string {
  const base = { kiri: 40, kanan: 60, tengah: 50 }[side];
  const offset = island.nodes.indexOf(node) - (island.nodes.length - 1) / 2;
  return `${Math.max(10, Math.min(90, base + offset * 26))}%`;
}

interface Island {
  key: string;
  eyebrow: string;
  title: string;
  art: string;
  nodes: JourneyMapNodeDTO[];
}

function toIslands(t: Translate, map: JourneyMapDTO): Island[] {
  const topicIslands = map.topics.map((topic, index) => ({
    key: topic.topicId,
    eyebrow: t("Pos {index}", { index: index + 1 }),
    title: topic.title,
    art: ISLES[index % ISLES.length],
    nodes: map.nodes.filter((node) => node.topicId === topic.topicId && node.kind !== "CHALLENGE"),
  }));
  const final = map.nodes.filter((node) => node.kind === "CHALLENGE");
  return [
    ...topicIslands,
    ...(final.length ? [{ key: "akhir", eyebrow: t("Tantangan akhir"), title: t(final[0].title), art: "rose", nodes: final }] : []),
  ].filter((island) => island.nodes.length > 0);
}

function MapView({ map, islands }: { map: JourneyMapDTO; islands: Island[] }) {
  const t = useT();
  const [selected, setSelected] = useState(map.recommendedNodeId);
  const nodeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  return (
    <ol className="relative mx-auto max-w-[520px] px-3.5 pb-[72px]">
      {islands.map((island, index) => {
        const final = island.key === "akhir";
        const left = index % 2 === 0;
        const open = island.nodes.find((node) => node.nodeId === selected);
        const hasNext = island.nodes.some((node) => node.nodeId === map.recommendedNodeId);
        const walked = island.nodes.every(isDone);
        return (
          <li key={island.key}>
            <section
              aria-label={`${island.eyebrow}: ${island.title}`}
              onKeyDown={(event) => {
                if (event.key === "Escape" && open) {
                  event.stopPropagation();
                  setSelected(null);
                  nodeRefs.current[open.nodeId]?.focus();
                }
              }}
            >
              <Reveal from="rise" className={cn("relative w-[86%] md:w-[72%]", final ? "mx-auto" : left ? "mr-auto" : "ml-auto")}>
                <div className={cn("relative z-[2] -mb-1 px-2", left && !final ? "text-right" : "text-left")}>
                  <span className="block text-base font-extrabold text-[#2D5570]">{island.eyebrow}</span>
                  <h2 className="eh-title text-[25px]">{island.title}</h2>
                </div>
                <div className="relative">
                  <Art src={`islands/map-${island.art}`} className="eh-float" priority={index < 2} />
                  {hasNext ? (
                    <div className={cn("pointer-events-none absolute -top-2 w-[74px] md:w-[96px]", left ? "-left-3 md:-left-[12%]" : "-right-3 md:-right-[8%]")}>
                      <Reveal from="drop" delay={0.65}>
                        <Fox mood="walk" />
                      </Reveal>
                    </div>
                  ) : null}
                  <div className="absolute inset-x-0 top-[24%] flex justify-center gap-[clamp(16px,9%,40px)]">
                    {island.nodes.map((node) => (
                      <div key={node.nodeId} className="flex flex-col items-center gap-3.5">
                        <div className={cn("relative", node.nodeId === map.recommendedNodeId && "eh-hop")}>
                          {node.nodeId === map.recommendedNodeId ? (
                            <span aria-hidden="true" className="eh-ring absolute -inset-x-2.5 -bottom-4 -top-2.5 rounded-full border-[5px] border-[#6346D9]" />
                          ) : null}
                          <button
                            ref={(el) => {
                              nodeRefs.current[node.nodeId] = el;
                            }}
                            type="button"
                            aria-expanded={selected === node.nodeId}
                            aria-controls={`node-card-${node.nodeId}`}
                            aria-label={`${t(KIND_LABEL[node.kind])} ${island.title}, ${t(STATE_LABEL[node.visualState])}`}
                            onClick={() => setSelected(selected === node.nodeId ? null : node.nodeId)}
                            className={cn(
                              "eh-disc relative md:!h-[60px] md:!w-[72px]",
                              isDone(node) ? "eh-disc-done" : node.nodeId === map.recommendedNodeId && "eh-disc-now"
                            )}
                          >
                            <NodeIcon node={node} />
                          </button>
                        </div>
                        <span aria-hidden="true" className="rounded-lg bg-white px-2.5 py-1 text-[15px] font-black leading-none">
                          {t(KIND_LABEL[node.kind])}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
              {open ? <NodeCard node={open} arrow={arrowAt(island, open, final ? "tengah" : left ? "kiri" : "kanan")} playHref={`/learn/adventures/${map.contextId}/play/${open.nodeId}`} /> : null}
            </section>
            {index < islands.length - 1 ? (
              <Reveal from="still">
              <svg aria-hidden="true" viewBox="0 0 100 74" preserveAspectRatio="none" className="eh-wipe -mb-1 -mt-3 block h-[74px] w-full overflow-visible" fill="none" strokeLinecap="round">
                <path
                  d={left ? "M42 0C42 40 60 30 60 74" : "M60 0C60 40 42 30 42 74"}
                  stroke={walked ? "#6346D9" : "#fff"}
                  strokeWidth="9"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              </Reveal>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function ListView({ map, islands }: { map: JourneyMapDTO; islands: Island[] }) {
  const t = useT();
  return (
    <ol className="relative mx-auto flex max-w-[640px] flex-col gap-4 px-5 pb-16">
      {islands.map((island) => (
        <li key={island.key} className="eh-wiggle rounded-3xl bg-white p-5">
          <span className="text-base font-extrabold text-[#2D5570]">{island.eyebrow}</span>
          <h2 className="eh-title text-[23px]">{island.title}</h2>
          <ul className="mt-2">
            {island.nodes.map((node) => (
              <li key={node.nodeId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-2 border-[#ECEDF5] py-3">
                <div className="min-w-0 flex-[1_1_150px] md:flex-[1_1_220px]">
                  <div className="font-black">
                    {t(KIND_LABEL[node.kind])}
                    <span className={cn("ml-2 font-extrabold", isDone(node) ? "text-[#167A4B]" : "text-[#4830A9]")}>
                      {t(STATE_LABEL[node.visualState])}
                    </span>
                  </div>
                  <div className="text-base text-[#4A4C66]">{describe(t, node)}</div>
                </div>
                <Link
                  href={`/learn/adventures/${map.contextId}/play/${node.nodeId}`}
                  aria-label={`${isDone(node) ? t("Ulangi") : t("Mulai")} ${t(KIND_LABEL[node.kind])} ${island.title}`}
                  className={cn("eh-btn eh-btn-sm", isDone(node) ? "eh-btn-white" : "eh-btn-primary")}
                >
                  {isDone(node) ? t("Ulangi") : t("Mulai")}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

/** Alasan misi pemulihan ditawarkan, dalam bahasa pengguna. */
export function recoveryText(t: Translate, item: RecoveryRecommendationDTO): string {
  return item.reasonCode === "below_threshold"
    ? t("Kamu masih sering keliru di {topicTitle}. Coba misi singkat ini.", { topicTitle: item.topicTitle })
    : t("Ada jawaban yang meleset di {topicTitle}. Mau coba satu soal lagi?", { topicTitle: item.topicTitle });
}

export function RecoveryButton({ contextId, topicId, className }: { contextId: string; topicId: string; className?: string }) {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function start() {
    setBusy(true);
    setError("");
    try {
      const { recoveryId } = await api<{ recoveryId: string }>(`/learning-contexts/${contextId}/recovery`, {
        method: "POST",
        body: { topicId, requestId: newRequestId() },
      });
      router.push(`/learn/adventures/${contextId}/play/pemulihan?misi=${recoveryId}`);
    } catch (failure) {
      setError(failureMessage(failure));
      setBusy(false);
    }
  }
  return (
    <>
      <FormError>{error}</FormError>
      <button type="button" disabled={busy} onClick={() => void start()} className={cn("eh-btn eh-btn-white", className)}>
        {busy ? t("Menyiapkan") : t("Ambil misi")}
      </button>
    </>
  );
}

function RecoveryCard({ contextId, item }: { contextId: string; item: RecoveryRecommendationDTO }) {
  const t = useT();
  return (
    <section className="flex flex-col gap-2.5 rounded-[22px] border-[2.5px] border-[#24243A] bg-[#FFC94D] p-5">
      <div className="flex items-end justify-between gap-2">
        <h2 className="eh-title text-[25px]">{t("Misi pemulihan: {topicTitle}", { topicTitle: item.topicTitle })}</h2>
        <div className="w-[74px] flex-none">
          <Fox mood="thinking" />
        </div>
      </div>
      <p className="text-[#3D3216]">{recoveryText(t, item)}{" "}
        {t("Boleh juga dilewati.")}</p>
      <RecoveryButton contextId={contextId} topicId={item.topicId} />
    </section>
  );
}

/** Tujuh bulatan: hari yang ada XP-nya diberi centang. */
function WeekDots({ rewards }: { rewards: RewardsSummaryDTO }) {
  const t = useT();
  return (
    <>
      <h2 className="eh-title mb-3.5 text-[22px]">{t("Minggu ini")}</h2>
      <ul className="flex gap-0.5">
        {thisWeek(rewards).map((day, index) => (
          <li key={day.label} className={cn("flex flex-1 flex-col items-center gap-1.5 text-[15px] font-extrabold", day.isToday ? "text-[#24243A]" : "text-[#5A5D75]")}>
            <span
              className={cn("eh-part grid h-8 w-8 place-items-center rounded-full", day.xp ? "bg-[#F8B83E] text-[#24243A]" : "bg-[#ECEDF5]")}
              style={{ animationDelay: `${0.3 + index * 0.09}s` }}
            >
              {day.xp ? <Check aria-hidden="true" className="h-[18px] w-[18px]" strokeWidth={4} /> : null}
              <span className="sr-only">{day.xp ? t("ada XP") : t("belum ada XP")}</span>
            </span>
            {t(day.label)}
          </li>
        ))}
      </ul>
    </>
  );
}

function JourneyMap({ map }: { map: JourneyMapDTO }) {
  const t = useT();
  const [view, setView] = useState<"peta" | "daftar">("peta");
  const ViewIcon = view === "peta" ? List : MapIcon;
  const islands = toIslands(t, map);
  const { data: rewards } = useApi<RewardsSummaryDTO>("/me/rewards");
  const mission = map.recoveryRecommendations.find((item) => item.hasAvailableReserve);
  return (
    <div className="xl:flex">
      <div className="relative min-w-0 flex-1 overflow-clip bg-[#BFE6FF] max-md:pt-3.5">
        <Cloud className="left-[3%] top-48 w-32" />
        <Cloud className="right-[2%] top-[640px] w-36" delay={5} />
        <Cloud className="-left-[4%] top-[1010px] w-40" delay={8} />
        <div className="relative z-[4] flex flex-wrap items-center justify-between gap-2.5 px-5 pt-5 max-md:hidden">
          <Link href="/learn" className="eh-up flex min-h-[46px] items-center gap-1.5 rounded-full bg-white pl-3 pr-[18px] text-base font-extrabold">
            <ChevronLeft aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
            {t("Semua mapel")}
          </Link>
          <Segmented
            label={t("Tampilan")}
            value={view}
            onChange={setView}
            options={[
              { value: "peta", label: t("Peta") },
              { value: "daftar", label: t("Daftar") },
            ]}
          />
        </div>
        <header className="relative z-[6] mx-5 md:sticky md:top-3 mb-8 mt-3.5 flex flex-col gap-2.5 rounded-[22px] max-md:mx-4 max-md:mb-6 max-md:mt-0 max-md:px-4 max-md:pb-4 max-md:pt-3.5 border-[2.5px] border-[#24243A] bg-[#6346D9] px-[22px] pb-5 pt-[18px] text-white shadow-[0_6px_0_#24243A]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
              <h1 className="eh-title text-[22px] md:text-[29px]">{map.title}</h1>
              {map.classroomName ? <span className="text-base">{map.classroomName}</span> : null}
            </div>
            <button
              type="button"
              aria-label={view === "peta" ? t("Tampilkan sebagai daftar") : t("Tampilkan sebagai peta")}
              onClick={() => setView(view === "peta" ? "daftar" : "peta")}
              className="grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-[14px] bg-[#4830A9] md:hidden"
            >
              <ViewIcon aria-hidden="true" className="h-6 w-6" strokeWidth={2.6} />
            </button>
          </div>
          <div className="flex items-center gap-3.5">
            <Meter label={t("Aktivitas selesai")} value={map.completedNodes} max={map.totalRequiredNodes} tone="#F8B83E" track="#4830A9" className="flex-1" />
            <span className="font-black">
              {t("{completedNodes} dari {totalRequiredNodes}", { completedNodes: map.completedNodes, totalRequiredNodes: map.totalRequiredNodes })}
            </span>
          </div>
          {map.completedAt ? <p className="font-extrabold text-[#FFE2A3]">{t("Semua pulau sudah kamu jelajahi. Mantap!")}</p> : null}
        </header>
        {view === "peta" ? <MapView map={map} islands={islands} /> : <ListView map={map} islands={islands} />}
      </div>

      <aside data-scene aria-label={t("Ringkasan")} className="flex flex-col gap-[18px] px-5 py-6 xl:sticky xl:top-0 xl:max-h-dvh xl:w-[330px] xl:flex-none xl:self-start xl:overflow-y-auto xl:overscroll-contain xl:[scrollbar-width:none]">
        <RewardPills className="max-md:hidden [&>span]:min-h-[50px] [&>span]:flex-1 [&>span]:justify-center [&>span]:rounded-2xl" />
        {mission ? (
          <Reveal delay={0.15}>
            <RecoveryCard contextId={map.contextId} item={mission} />
          </Reveal>
        ) : null}
        {rewards ? (
          <Reveal delay={0.25} className="rounded-[22px] border-[2.5px] border-[#DADBEA] p-5">
            <WeekDots rewards={rewards} />
          </Reveal>
        ) : null}
        <Reveal delay={0.35} className="rounded-[22px] border-[2.5px] border-[#DADBEA] p-5">
          <h2 className="eh-title mb-1 text-[22px]">{t("Pemahamanmu")}</h2>
          <p className="mb-3 text-base text-[#4A4C66]">{t("Dari jawaban latihanmu sejauh ini.")}</p>
          <ul className="flex flex-col gap-3">
            {map.topics.map((topic) => (
              <li key={topic.topicId}>
                <div className="font-extrabold leading-snug">{topic.title}</div>
                <div className="text-base font-extrabold" style={{ color: EVIDENCE[topic.status].tone }}>
                  {t(EVIDENCE[topic.status].label)}
                  {topic.observedCount
                    ? t(", {count} dari {observedCount} tepat", { count: topic.correctEquivalent.toLocaleString(localeTag(), { maximumFractionDigits: 1 }), observedCount: topic.observedCount })
                    : ""}
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
        <p className="px-1 text-base text-[#4A4C66]">
          {map.reviewedByTeacher
            ? t("Disusun AI dan sudah ditinjau gurumu.")
            : t("Disusun AI, jadi bisa saja ada yang keliru. Laporkan dari soalnya kalau ketemu.")}
          {map.mode === "classroom" ? t(" Gurumu bisa lihat progresmu di petualangan ini.") : ""}
        </p>
      </aside>
    </div>
  );
}

export function JourneyMapClient({ contextId }: { contextId: string }) {
  const t = useT();
  const state = useApi<JourneyMapDTO>(`/learning-contexts/${contextId}/map`);
  return (
    <Loaded state={state} loading={t("Membuka peta")} skeleton={<MapSkeleton />}>
      {(map) => <JourneyMap map={map} />}
    </Loaded>
  );
}
