"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Check, ChevronLeft, Flag, Play, RotateCcw, Star } from "lucide-react";
import type {
  AdventureThemeId,
  JourneyMapDTO,
  JourneyMapNodeDTO,
  RecoveryRecommendationDTO,
  TopicEvidenceStatus,
} from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, newRequestId, useApi } from "./api";
import { Art, Cloud, Fox, FormError, Loaded, Meter, Segmented } from "./ui";

const ISLES: AdventureThemeId[] = ["emerald", "amber", "indigo", "sky"];
const KIND_LABEL = { LESSON: "Pelajaran", PRACTICE: "Latihan", CHALLENGE: "Tantangan", RECOVERY: "Pemulihan" } as const;
const XP = { LESSON: 5, PRACTICE: 10, CHALLENGE: 25, RECOVERY: 10 } as const;
const STATE_LABEL = {
  completed: "selesai",
  recommended: "berikutnya",
  available: "terbuka",
  review_suggested: "disarankan diulang",
} as const;
const EVIDENCE: Record<TopicEvidenceStatus, { label: string; tone: string }> = {
  not_assessed: { label: "Belum ada latihan", tone: "#5A5D75" },
  early_evidence: { label: "Baru sedikit jawaban", tone: "#5A5D75" },
  review_recommended: { label: "Coba ulang lagi", tone: "#96203A" },
  developing: { label: "Mulai paham", tone: "#8B530C" },
  doing_well: { label: "Sudah lancar", tone: "#167A4B" },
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

function describe(node: JourneyMapNodeDTO): string {
  if (node.visualState === "review_suggested") return "Beberapa jawabanmu masih meleset. Mau coba ulang?";
  if (isDone(node)) return "Sudah selesai. Bisa diulang kapan saja.";
  const body = node.kind === "LESSON" ? `${node.lessonBlockCount} bacaan singkat` : `${node.itemCount} soal`;
  return `${body}. +${XP[node.kind]} XP`;
}

function NodeCard({ node, playHref }: { node: JourneyMapNodeDTO; playHref: string }) {
  const done = isDone(node);
  return (
    <div className="eh-pop relative z-[3] mx-auto mt-3 flex max-w-[400px] flex-col gap-1.5 rounded-[22px] border-[2.5px] border-[#24243A] bg-white px-[22px] pb-6 pt-5">
      <h3 className="eh-title text-[23px]">{node.title}</h3>
      <p className="text-[#4A4C66]">{describe(node)}</p>
      <Link href={playHref} className={cn("eh-btn mt-2.5", done ? "eh-btn-white" : "eh-btn-primary")}>
        {done ? "Ulangi" : "Mulai"}
      </Link>
    </div>
  );
}

interface Island {
  key: string;
  eyebrow: string;
  title: string;
  art: string;
  nodes: JourneyMapNodeDTO[];
}

function toIslands(map: JourneyMapDTO): Island[] {
  const topicIslands = map.topics.map((topic, index) => ({
    key: topic.topicId,
    eyebrow: `Pos ${index + 1}`,
    title: topic.title,
    art: ISLES[index % ISLES.length],
    nodes: map.nodes.filter((node) => node.topicId === topic.topicId && node.kind !== "CHALLENGE"),
  }));
  const final = map.nodes.filter((node) => node.kind === "CHALLENGE");
  return [
    ...topicIslands,
    ...(final.length ? [{ key: "akhir", eyebrow: "Tantangan akhir", title: final[0].title, art: "rose", nodes: final }] : []),
  ].filter((island) => island.nodes.length > 0);
}

function MapView({ map, islands }: { map: JourneyMapDTO; islands: Island[] }) {
  const [selected, setSelected] = useState(map.recommendedNodeId);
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
            <section aria-label={`${island.eyebrow}: ${island.title}`}>
              <div className={cn("eh-pin relative w-[86%] md:w-[72%]", final ? "mx-auto" : left ? "mr-auto" : "ml-auto")}>
                <div className={cn("relative z-[2] -mb-1 px-2", left && !final ? "text-right" : "text-left")}>
                  <span className="block text-base font-extrabold text-[#2D5570]">{island.eyebrow}</span>
                  <h2 className="eh-title text-[25px]">{island.title}</h2>
                </div>
                <div className="relative">
                  <Art src={`islands/map-${island.art}`} className="eh-float" priority={index < 2} />
                  {hasNext ? (
                    <div className={cn("pointer-events-none absolute -top-2 w-[74px] md:w-[96px]", left ? "-left-3 md:-left-[12%]" : "-right-3 md:-right-[8%]")}>
                      <Fox />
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
                            type="button"
                            aria-expanded={selected === node.nodeId}
                            aria-label={`${KIND_LABEL[node.kind]} ${island.title}, ${STATE_LABEL[node.visualState]}`}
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
                          {KIND_LABEL[node.kind]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {open ? <NodeCard node={open} playHref={`/learn/adventures/${map.contextId}/play/${open.nodeId}`} /> : null}
            </section>
            {index < islands.length - 1 ? (
              <svg aria-hidden="true" viewBox="0 0 100 74" preserveAspectRatio="none" className="-mb-1 -mt-3 block h-[74px] w-full overflow-visible" fill="none" strokeLinecap="round">
                <path
                  d={left ? "M42 0C42 40 60 30 60 74" : "M60 0C60 40 42 30 42 74"}
                  stroke={walked ? "#6346D9" : "#fff"}
                  strokeWidth="9"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function ListView({ map, islands }: { map: JourneyMapDTO; islands: Island[] }) {
  return (
    <ol className="relative mx-auto flex max-w-[640px] flex-col gap-4 px-5 pb-16">
      {islands.map((island) => (
        <li key={island.key} className="rounded-3xl bg-white p-5">
          <span className="text-base font-extrabold text-[#2D5570]">{island.eyebrow}</span>
          <h2 className="eh-title text-[23px]">{island.title}</h2>
          <ul className="mt-2">
            {island.nodes.map((node) => (
              <li key={node.nodeId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-2 border-[#ECEDF5] py-3">
                <div className="min-w-0 flex-[1_1_220px]">
                  <div className="font-black">
                    {KIND_LABEL[node.kind]}
                    <span className={cn("ml-2 font-extrabold", isDone(node) ? "text-[#167A4B]" : "text-[#4830A9]")}>
                      {STATE_LABEL[node.visualState]}
                    </span>
                  </div>
                  <div className="text-base text-[#4A4C66]">{describe(node)}</div>
                </div>
                <Link
                  href={`/learn/adventures/${map.contextId}/play/${node.nodeId}`}
                  aria-label={`${isDone(node) ? "Ulangi" : "Mulai"} ${KIND_LABEL[node.kind]} ${island.title}`}
                  className={cn("eh-btn eh-btn-sm", isDone(node) ? "eh-btn-white" : "eh-btn-primary")}
                >
                  {isDone(node) ? "Ulangi" : "Mulai"}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}

export function RecoveryButton({ contextId, topicId, className }: { contextId: string; topicId: string; className?: string }) {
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
        {busy ? "Menyiapkan" : "Ambil misi"}
      </button>
    </>
  );
}

function RecoveryCard({ contextId, item }: { contextId: string; item: RecoveryRecommendationDTO }) {
  return (
    <section className="flex flex-col gap-2.5 rounded-[22px] border-[2.5px] border-[#24243A] bg-[#FFC94D] p-5">
      <div className="flex items-end justify-between gap-2">
        <h2 className="eh-title text-[25px]">Misi pemulihan: {item.topicTitle}</h2>
        <div className="w-[74px] flex-none">
          <Fox mood="thinking" />
        </div>
      </div>
      <p className="text-[#3D3216]">{item.explanation} Boleh juga dilewati.</p>
      <RecoveryButton contextId={contextId} topicId={item.topicId} />
    </section>
  );
}

function JourneyMap({ map }: { map: JourneyMapDTO }) {
  const [view, setView] = useState<"peta" | "daftar">("peta");
  const islands = toIslands(map);
  const mission = map.recoveryRecommendations.find((item) => item.hasAvailableReserve);
  return (
    <div className="xl:flex">
      <div className="relative min-w-0 flex-1 overflow-clip bg-[#BFE6FF]">
        <Cloud className="left-[3%] top-48 w-32" />
        <Cloud className="right-[2%] top-[640px] w-36" delay={5} />
        <Cloud className="-left-[4%] top-[1010px] w-40" delay={8} />
        <div className="relative z-[4] flex flex-wrap items-center justify-between gap-2.5 px-5 pt-5">
          <Link href="/learn" className="flex min-h-[46px] items-center gap-1.5 rounded-full bg-white pl-3 pr-[18px] text-base font-extrabold">
            <ChevronLeft aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
            Semua mapel
          </Link>
          <Segmented
            label="Tampilan"
            value={view}
            onChange={setView}
            options={[
              { value: "peta", label: "Peta" },
              { value: "daftar", label: "Daftar" },
            ]}
          />
        </div>
        <header className="relative z-[4] mx-5 mb-8 mt-3.5 flex flex-col gap-2.5 rounded-[22px] border-[2.5px] border-[#24243A] bg-[#6346D9] px-[22px] pb-5 pt-[18px] text-white shadow-[0_6px_0_#24243A]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h1 className="eh-title text-[29px]">{map.title}</h1>
            {map.classroomName ? <span className="text-base">{map.classroomName}</span> : null}
          </div>
          <div className="flex items-center gap-3.5">
            <Meter label="Aktivitas selesai" value={map.completedNodes} max={map.totalRequiredNodes} tone="#F8B83E" track="#4830A9" className="flex-1" />
            <span className="font-black">
              {map.completedNodes} dari {map.totalRequiredNodes}
            </span>
          </div>
          {map.completedAt ? <p className="font-extrabold text-[#FFE2A3]">Semua pulau sudah kamu jelajahi. Mantap!</p> : null}
        </header>
        {view === "peta" ? <MapView map={map} islands={islands} /> : <ListView map={map} islands={islands} />}
      </div>

      <aside aria-label="Ringkasan" className="flex flex-col gap-[18px] px-5 py-6 xl:w-[330px] xl:flex-none">
        {mission ? <RecoveryCard contextId={map.contextId} item={mission} /> : null}
        <section className="rounded-[22px] border-[2.5px] border-[#DADBEA] p-5">
          <h2 className="eh-title mb-1 text-[22px]">Pemahamanmu</h2>
          <p className="mb-3 text-base text-[#4A4C66]">Dari jawaban latihanmu sejauh ini.</p>
          <ul className="flex flex-col gap-3">
            {map.topics.map((topic) => (
              <li key={topic.topicId}>
                <div className="font-extrabold leading-snug">{topic.title}</div>
                <div className="text-base font-extrabold" style={{ color: EVIDENCE[topic.status].tone }}>
                  {EVIDENCE[topic.status].label}
                  {topic.observedCount
                    ? `, ${topic.correctEquivalent.toLocaleString("id-ID", { maximumFractionDigits: 1 })} dari ${topic.observedCount} tepat`
                    : ""}
                </div>
              </li>
            ))}
          </ul>
        </section>
        <p className="px-1 text-base text-[#4A4C66]">
          {map.reviewedByTeacher
            ? "Disusun AI dan sudah ditinjau gurumu."
            : "Disusun AI, jadi bisa saja ada yang keliru. Laporkan dari soalnya kalau ketemu."}
          {map.mode === "classroom" ? " Gurumu bisa lihat progresmu di petualangan ini." : ""}
        </p>
      </aside>
    </div>
  );
}

export function JourneyMapClient({ contextId }: { contextId: string }) {
  const state = useApi<JourneyMapDTO>(`/learning-contexts/${contextId}/map`);
  return (
    <Loaded state={state} loading="Membuka peta">
      {(map) => <JourneyMap map={map} />}
    </Loaded>
  );
}
