"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, Flag, Play, RotateCcw, Star } from "lucide-react";
import type {
  JourneyMapDTO,
  JourneyMapNodeDTO,
  RecoveryRecommendationDTO,
  RewardsSummaryDTO,
  TopicEvidenceStatus,
} from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, newRequestId, useApi } from "./api";
import { BackPill, Board, ISLES, PAGE } from "@/components/kertas/kit";
import { Cut, Diorama, Prop } from "@/components/kertas/parts";
import type { SpriteName } from "@/components/kertas/sprites";
import { FormError, Loaded, Meter, Segmented } from "./ui";
import { MapSkeleton } from "./PanelLoading";
import { thisWeek } from "@/lib/this-week";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg, type Translate } from "@/lib/i18n/translate";
import { localeTag } from "@/lib/i18n/dates";

const ART: SpriteName[] = ["bunga", "pohon1", "katak", "jamur", "semak"];
const KIND_LABEL = { LESSON: msg("Pelajaran"), PRACTICE: msg("Latihan"), CHALLENGE: msg("Tantangan"), RECOVERY: msg("Pemulihan") } as const;
const XP = { LESSON: 5, PRACTICE: 10, CHALLENGE: 25, RECOVERY: 10 } as const;
const STATE_LABEL = {
  completed: msg("selesai"),
  recommended: msg("berikutnya"),
  available: msg("terbuka"),
  review_suggested: msg("disarankan diulang"),
} as const;
const EVIDENCE: Record<TopicEvidenceStatus, { label: string; tone: string }> = {
  not_assessed: { label: msg("Belum ada latihan"), tone: "#5B4A80" },
  early_evidence: { label: msg("Baru sedikit jawaban"), tone: "#5B4A80" },
  review_recommended: { label: msg("Coba ulang lagi"), tone: "#96203A" },
  developing: { label: msg("Mulai paham"), tone: "#8A5200" },
  doing_well: { label: msg("Sudah lancar"), tone: "#167A4B" },
};

const isDone = (node: JourneyMapNodeDTO) => node.completedAt !== null;

function NodeIcon({ node }: { node: JourneyMapNodeDTO }) {
  const props = { "aria-hidden": true, className: "h-9 w-9", strokeWidth: 3.6 } as const;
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

interface Island {
  key: string;
  eyebrow: string;
  title: string;
  isle: SpriteName;
  art: SpriteName;
  nodes: JourneyMapNodeDTO[];
}

function toIslands(t: Translate, map: JourneyMapDTO): Island[] {
  const topicIslands = map.topics.map((topic, index) => ({
    key: topic.topicId,
    eyebrow: t("Pos {index}", { index: index + 1 }),
    title: topic.title,
    isle: ISLES[index % (ISLES.length - 1)],
    art: ART[index % ART.length],
    nodes: map.nodes.filter((node) => node.topicId === topic.topicId && node.kind !== "CHALLENGE"),
  }));
  const final = map.nodes.filter((node) => node.kind === "CHALLENGE");
  return [
    ...topicIslands,
    ...(final.length ? [{ key: "akhir", eyebrow: t("Penutup pulau"), title: t(final[0].title), isle: "pulauT" as const, art: "candi2" as const, nodes: final }] : []),
  ].filter((island) => island.nodes.length > 0);
}

/** Letak tengah tiap pulau dalam persen lebar peta. */
const SPOTS = [30, 68, 34, 70, 48];
/** Tinggi satu pulau beserta jalannya, dalam satuan gambar garisnya. */
const STEP = 100;

/** Jalan titik-titik antar pulau. Di HP pulaunya sejajar di tengah, jadi jalannya melengkung ke samping. */
function trail(count: number, narrow: boolean): string {
  const x = (index: number) => (narrow ? 500 : SPOTS[index % SPOTS.length] * 10);
  const y = (index: number) => 40 + index * STEP;
  return Array.from({ length: count - 1 }, (_, i) => {
    const bend = i % 2 ? 860 : 140;
    return narrow ? `C${bend} ${y(i) + 25} ${bend} ${y(i + 1) - 25} 500 ${y(i + 1)}` : `C${x(i)} ${y(i) + 50} ${x(i + 1)} ${y(i + 1) - 50} ${x(i + 1)} ${y(i + 1)}`;
  }).reduce((path, part) => path + part, `M${x(0)} ${y(0)}`);
}

function Trail({ count, narrow }: { count: number; narrow: boolean }) {
  return (
    <svg aria-hidden="true" viewBox={`0 0 1000 ${count * STEP}`} preserveAspectRatio="none" className={cn("absolute inset-0 h-full w-full", narrow ? "md:hidden" : "max-md:hidden")}>
      <path d={trail(count, narrow)} fill="none" stroke="#fff" strokeWidth={narrow ? 12 : 15} strokeLinecap="round" strokeDasharray="1 34" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function MapView({ map, islands, selected, onSelect }: { map: JourneyMapDTO; islands: Island[]; selected: string | undefined; onSelect: (nodeId: string) => void }) {
  const t = useT();
  return (
    <div className="relative mt-5">
      <Trail count={islands.length} narrow />
      <Trail count={islands.length} narrow={false} />
      <ol>
        {islands.map((island, index) => {
          const here = island.nodes.some((node) => node.nodeId === map.recommendedNodeId);
          return (
            <li key={island.key} data-watch="1" suppressHydrationWarning className="relative h-[316px] md:h-[328px]">
              <section
                aria-label={`${island.eyebrow}: ${island.title}`}
                className="absolute left-1/2 top-4 w-[300px] -translate-x-1/2 md:left-[var(--x)] md:w-[min(400px,58%)]"
                style={{ "--x": `${SPOTS[index % SPOTS.length]}%` }}
              >
                {here ? <Cut name="r_teropong" width="34%" className="k-stand !absolute -left-1 -top-4 z-[3] md:-left-[6%] md:-top-9" delay={500} /> : null}
                <Diorama width="100%" ratio="1 / .62">
                  <Prop name={island.isle} size={100} x={50} bottom={0} z={-20} />
                  <Prop name={island.art} size={island.art === "candi2" ? 24 : 17} x={index % 2 ? 9 : 91} bottom={62} z={20} delay={120} />
                </Diorama>
                <div className="absolute inset-x-0 top-0 z-[2] flex justify-center gap-[22px] md:top-1.5 md:gap-[30px]">
                  {island.nodes.map((node) => {
                    const next = node.nodeId === map.recommendedNodeId;
                    return (
                      <button
                        key={node.nodeId}
                        type="button"
                        aria-pressed={selected === node.nodeId}
                        aria-label={`${t(KIND_LABEL[node.kind])} ${island.title}, ${t(STATE_LABEL[node.visualState])}`}
                        onClick={() => onSelect(node.nodeId)}
                        className={cn("k-node max-md:!h-[78px] max-md:!w-[78px]", next && "k-hop")}
                        style={{ "--w": node.visualState === "review_suggested" ? "#FFB3C1" : isDone(node) ? "#4FDB95" : next ? "#FFD23F" : "#E9E2FA" }}
                      >
                        <NodeIcon node={node} />
                      </button>
                    );
                  })}
                </div>
                <div className="k-card relative mx-auto -mt-[29%] w-max max-w-[94%] !rounded-[22px] px-[22px] pb-[11px] pt-2.5 text-center" data-board="1">
                  <span className="block text-[15px] font-black text-[#5B2BE0]">{island.eyebrow}</span>
                  <h2 className="eh-title line-clamp-3 break-words text-[21px] md:text-[25px]">{island.title}</h2>
                </div>
              </section>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function ListView({ map, islands }: { map: JourneyMapDTO; islands: Island[] }) {
  const t = useT();
  return (
    <ol className="flex flex-col gap-[18px]">
      {islands.map((island) => (
        <li key={island.key}>
          <Board>
            <span className="text-[15px] font-black text-[#5B2BE0]">{island.eyebrow}</span>
            <h2 className="eh-title break-words text-[25px]">{island.title}</h2>
            <ul className="mt-2">
              {island.nodes.map((node) => (
                <li key={node.nodeId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-[3px] border-[#EFE8D6] py-3">
                  <div className="min-w-0 flex-[1_1_150px] md:flex-[1_1_220px]">
                    <div className="font-black">
                      {t(KIND_LABEL[node.kind])}
                      <span className={cn("ml-2", isDone(node) ? "text-[#167A4B]" : "text-[#5B2BE0]")}>{t(STATE_LABEL[node.visualState])}</span>
                    </div>
                    <div className="text-base">{describe(t, node)}</div>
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
          </Board>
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
      <button type="button" disabled={busy} onClick={() => void start()} className={cn("eh-btn eh-btn-ink", className)}>
        {busy ? t("Menyiapkan") : t("Ambil misi")}
      </button>
    </>
  );
}

function RecoveryCard({ contextId, item }: { contextId: string; item: RecoveryRecommendationDTO }) {
  const t = useT();
  return (
    <Board tone="#FFD23F">
      <Cut name="sobek" width={150} style={{ margin: "0 auto" }} />
      <h2 className="eh-title mt-3.5 break-words text-[26px]">{t("{topicTitle} masih goyah", { topicTitle: item.topicTitle })}</h2>
      <p className="mb-4 mt-1.5">
        {recoveryText(t, item)} {t("Boleh juga dilewati.")}
      </p>
      <RecoveryButton contextId={contextId} topicId={item.topicId} className="w-full" />
    </Board>
  );
}

/** Tujuh api: hari yang ada XP-nya menyala. */
function WeekFlames({ rewards }: { rewards: RewardsSummaryDTO }) {
  const t = useT();
  return (
    <Board>
      <h2 className="eh-title text-[26px]">{t("Minggu ini")}</h2>
      <ul className="mt-3.5 grid grid-cols-7 gap-1 text-center text-[15px] font-black">
        {thisWeek(rewards).map((day) => (
          <li key={day.label} className={day.isToday ? "text-[#5B2BE0]" : undefined}>
            <Cut name="api" width={30} style={{ margin: "0 auto 6px", filter: day.xp ? undefined : "grayscale(1) opacity(.3)" }} />
            {t(day.label)}
            <span className="sr-only">, {day.xp ? t("ada XP") : t("belum ada XP")}</span>
          </li>
        ))}
      </ul>
    </Board>
  );
}

function JourneyMap({ map }: { map: JourneyMapDTO }) {
  const t = useT();
  const [view, setView] = useState<"peta" | "daftar">("peta");
  const [selected, setSelected] = useState(map.recommendedNodeId ?? map.nodes[0]?.nodeId);
  const islands = toIslands(t, map);
  const { data: rewards } = useApi<RewardsSummaryDTO>("/me/rewards");
  const mission = map.recoveryRecommendations.find((item) => item.hasAvailableReserve);
  const node = map.nodes.find((item) => item.nodeId === selected);
  const island = islands.find((item) => item.nodes.some((entry) => entry.nodeId === selected));
  return (
    <div className={cn(PAGE, "xl:!grid xl:grid-cols-[minmax(0,1fr)_326px] xl:items-start xl:!gap-x-[34px]")}>
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BackPill href="/learn">{t("Semua pulau")}</BackPill>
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
        <header data-board="1" className="k-card border-[7px] border-white !bg-[#6C35F0] px-5 py-[18px] !text-white md:border-8 md:px-8 md:py-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h1 className="eh-title min-w-0 break-words text-[28px] !leading-none md:text-[40px]">{map.title}</h1>
            {map.classroomName ? <span className="font-black">{map.classroomName}</span> : null}
          </div>
          <div className="mt-3 flex items-center gap-3.5">
            <Meter label={t("Aktivitas selesai")} value={map.completedNodes} max={map.totalRequiredNodes} tone="#FFD23F" track="#4A1FB8" className="!h-[18px] flex-1" />
            <span className="font-black">{t("{completedNodes} dari {totalRequiredNodes}", { completedNodes: map.completedNodes, totalRequiredNodes: map.totalRequiredNodes })}</span>
          </div>
          {map.completedAt ? <p className="mt-2 font-black text-[#FFE08A]">{t("Semua pulau sudah kamu jelajahi. Mantap!")}</p> : null}
        </header>
        {view === "peta" ? <MapView map={map} islands={islands} selected={selected} onSelect={setSelected} /> : <ListView map={map} islands={islands} />}
      </div>

      {/* Di HP kartu pos menempel di atas tab bawah selama petanya digulir, jadi harus sejajar dengan petanya. */}
      <aside aria-label={t("Ringkasan")} className="flex flex-col gap-6 max-xl:contents xl:sticky xl:top-[30px]">
        {node && island && view === "peta" ? (
          <Board aria-live="polite" className="border-[6px] border-[#FFD23F] max-xl:sticky max-xl:bottom-[calc(var(--tabs,0px)+20px)] max-xl:z-[6] max-md:!p-4 md:border-8">
            <span className="font-black text-[#5B2BE0]">
              {island.eyebrow}, {t(KIND_LABEL[node.kind]).toLowerCase()}
            </span>
            <h2 className="eh-title mb-1.5 mt-0.5 break-words text-[23px] md:mb-2 md:text-[29px]">{island.title}</h2>
            <p className="mb-3 md:mb-4">{describe(t, node)}</p>
            <Link href={`/learn/adventures/${map.contextId}/play/${node.nodeId}`} className="eh-btn eh-btn-primary w-full">
              {isDone(node) ? t("Ulangi") : t("Mulai")}
            </Link>
          </Board>
        ) : null}
        {mission ? <RecoveryCard contextId={map.contextId} item={mission} /> : null}
        {rewards ? <WeekFlames rewards={rewards} /> : null}
        <Board data-watch="1">
          <h2 className="eh-title text-[26px]">{t("Yang udah kamu kuasai")}</h2>
          <ul>
            {map.topics.map((topic) => {
              const { label, tone } = EVIDENCE[topic.status];
              return (
                <li key={topic.topicId} className="mt-[15px]">
                  <div className="font-black leading-snug">{topic.title}</div>
                  <div className="mb-1.5 text-base font-black" style={{ color: tone }}>
                    {t(label)}
                    {topic.observedCount
                      ? t(", {count} dari {observedCount} tepat", { count: topic.correctEquivalent.toLocaleString(localeTag(), { maximumFractionDigits: 1 }), observedCount: topic.observedCount })
                      : ""}
                  </div>
                  <Meter label={t("Jawaban tepat di {title}", { title: topic.title })} value={topic.correctEquivalent} max={topic.observedCount} tone={topic.status === "doing_well" ? "#2FC98B" : topic.status === "review_recommended" ? "#FF7D92" : "#FFB020"} track="#E6E0F5" className="!h-3.5" />
                </li>
              );
            })}
          </ul>
        </Board>
        <p className="px-1 text-base font-extrabold">
          {map.reviewedByTeacher ? t("Disusun AI dan sudah ditinjau gurumu.") : t("Disusun AI, jadi bisa saja ada yang keliru. Laporkan dari soalnya kalau ketemu.")}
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
