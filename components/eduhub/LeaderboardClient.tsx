"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { ClassroomSummaryDTO, LeaderboardDTO, LeaderboardRowDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import { Art, Cloud, Loaded, Segmented, StateMessage } from "./ui";

const PODIUM = [
  { index: 1, art: "silver", push: "pt-11" },
  { index: 0, art: "gold", push: "" },
  { index: 2, art: "bronze", push: "pt-[74px]" },
] as const;

function Avatar({ id, size, className }: { id: number; size: number; className?: string }) {
  return (
    <Image src={`/eduhub/avatars/${id}.svg`} alt="" aria-hidden="true" width={size} height={size} unoptimized className={cn("flex-none object-contain", className)} />
  );
}

const nameOf = (row: LeaderboardRowDTO) => (row.isMe ? `${row.nickname} (kamu)` : row.nickname);

function Podium({ rows, showGrade }: { rows: LeaderboardRowDTO[]; showGrade: boolean }) {
  return (
    <ol aria-label="Tiga teratas" className="mx-auto flex w-full max-w-[700px] items-start gap-[clamp(4px,2vw,22px)]">
      {PODIUM.map(({ index, art, push }) => {
        const row = rows[index];
        if (!row) return <li key={art} aria-hidden="true" className="flex-1" />;
        return (
          <li key={art} className={cn("eh-pin flex min-w-0 flex-1 flex-col items-center", push)} style={{ animationDelay: `${0.35 - index * 0.12}s` }}>
            <div className="eh-float relative w-full max-w-[230px] pt-[clamp(38px,8vw,60px)]" style={{ animationDelay: `-${index * 1.3}s` }}>
              <div className="absolute inset-x-0 top-0 z-[1] flex justify-center">
                <Avatar id={row.avatar} size={92} className={cn("h-auto w-[clamp(58px,9vw,92px)]", index === 0 && "eh-medal")} />
              </div>
              <div className="relative">
                <Art src={`islands/podium-${art}`} />
                <span className="absolute left-1/2 top-[46%] grid h-[clamp(30px,6vw,50px)] w-[clamp(30px,6vw,50px)] -translate-x-1/2 place-items-center rounded-full border-[3.5px] border-[#24243A] bg-white">
                  <span className="eh-title text-[clamp(18px,3.4vw,30px)] !leading-none">
                    <span className="sr-only">Urutan </span>
                    {row.rank}
                  </span>
                </span>
              </div>
            </div>
            <div className="eh-title mt-1 max-w-full truncate text-[clamp(18px,2.6vw,24px)]">{nameOf(row)}</div>
            <div className="font-black text-[#2D4256]">{row.xp.toLocaleString("id-ID")} XP</div>
            {showGrade && row.grade ? <div className="text-[15px] text-[#2D4256]">Kelas {row.grade}</div> : null}
          </li>
        );
      })}
    </ol>
  );
}

function Row({ row, showGrade }: { row: LeaderboardRowDTO; showGrade: boolean }) {
  return (
    <li
      aria-current={row.isMe ? "true" : undefined}
      className={cn(
        "eh-pin flex min-h-[66px] items-center gap-3.5 rounded-[20px] border-[2.5px] py-1.5 pl-3.5 pr-5",
        row.isMe ? "border-[#6346D9] bg-[#EEE9FF] text-[#4830A9]" : "border-transparent"
      )}
    >
      <span className="eh-title min-w-[34px] text-center text-[22px]">{row.rank.toLocaleString("id-ID")}</span>
      <Avatar id={row.avatar} size={46} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-lg font-black">{nameOf(row)}</span>
        {showGrade && row.grade ? <span className="block text-[15px] text-[#4A4C66]">Kelas {row.grade}</span> : null}
      </span>
      <span className="whitespace-nowrap text-lg font-black">{row.xp.toLocaleString("id-ID")} XP</span>
    </li>
  );
}

function message(board: LeaderboardDTO): string {
  if (!board.visible) return "Kamu lagi nggak ikut peringkat, jadi namamu nggak tampil di sini.";
  if (!board.me || board.me.xp === 0) return "Kamu belum punya XP minggu ini. Satu pelajaran aja sudah cukup buat masuk.";
  if (board.me.rank === 1) return "Kamu di puncak minggu ini!";
  if (board.xpToNext) return `${board.xpToNext} XP lagi buat nyamain yang di atasmu.`;
  return `Kamu urutan ${board.me.rank.toLocaleString("id-ID")}.`;
}

export function LeaderboardClient({ grade }: { grade: number | null }) {
  const classes = useApi<ClassroomSummaryDTO[]>("/classes");
  const joined = (classes.data ?? []).filter((item) => item.role === "student" && !item.archivedAt);
  const tabs = [
    ...joined.map((item) => ({ value: item.id, label: item.name })),
    ...(grade ? [{ value: "grade", label: `Semua kelas ${grade}` }] : []),
    { value: "all", label: "Semua EduHub" },
  ];
  const [chosen, setChosen] = useState<string | null>(null);
  const tab = chosen ?? (classes.loading ? null : tabs[0].value);
  const query = tab === null ? null : tab === "all" || tab === "grade" ? `scope=${tab}` : `scope=class&classroomId=${tab}`;
  const board = useApi<LeaderboardDTO>(query ? `/leaderboard?${query}` : null);
  const showGrade = tab === "all";

  return (
    <div>
      <section className="relative overflow-clip bg-[#C4E7FF]">
        <Cloud className="left-[2%] top-36 w-32" />
        <Cloud className="right-[3%] top-28 w-40" delay={6} />
        <div className="relative mx-auto flex max-w-[860px] flex-col gap-6 px-5 pb-7 pt-8 md:px-7">
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3.5">
            <div>
              <h1 className="eh-title text-[clamp(34px,4.4vw,48px)]">Peringkat</h1>
              <p className="text-[#2D4256]">XP minggu ini. Mulai dari nol lagi hari Senin.</p>
            </div>
            <Segmented label="Peringkat siapa" value={tab ?? ""} onChange={setChosen} options={tabs} className="!bg-white [&>button[aria-pressed=true]]:!bg-[#6346D9] [&>button[aria-pressed=true]]:!text-white" />
          </div>
          <Loaded state={board} loading="Lagi hitung XP">
            {(data) =>
              data.top.length ? (
                <Podium key={tab} rows={data.top.slice(0, 3)} showGrade={showGrade} />
              ) : (
                <StateMessage mood="encourage" title="Masih kosong">
                  Belum ada yang dapat XP minggu ini. Kamu bisa jadi yang pertama.
                </StateMessage>
              )
            }
          </Loaded>
        </div>
      </section>
      {board.data ? (
        <div className="mx-auto flex max-w-[760px] flex-col gap-5 px-5 pb-14 pt-[26px] md:px-7">
          <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
            <p className="flex-[1_1_260px] text-lg font-extrabold">{message(board.data)}</p>
            <Link href="/learn" className="eh-btn eh-btn-primary max-md:w-full">
              Cari XP
            </Link>
          </div>
          {board.data.top.length > 3 ? (
            <ol start={4} aria-label="Urutan berikutnya" className="flex flex-col gap-1">
              {board.data.top.slice(3).map((row) => (
                <Row key={row.rank} row={row} showGrade={showGrade} />
              ))}
            </ol>
          ) : null}
          {board.data.around.length ? (
            <>
              <div aria-hidden="true" className="flex justify-center gap-[7px]">
                {[0, 1, 2].map((dot) => (
                  <span key={dot} className="h-2 w-2 rounded-full bg-[#A9ABC4]" />
                ))}
              </div>
              <ol aria-label="Di sekitarmu" className="flex flex-col gap-1">
                {board.data.around.map((row) => (
                  <Row key={row.rank} row={row} showGrade={showGrade} />
                ))}
              </ol>
            </>
          ) : null}
          <p className="text-base text-[#4A4C66]">
            Yang tampil cuma nama panggilan, kelas, dan XP.{" "}
            <Link href="/settings?tab=pengaturan" className="eh-link">
              {board.data.visible ? "Nggak mau ikut? Matikan di pengaturan" : "Mau ikut lagi? Nyalakan di pengaturan"}
            </Link>
          </p>
        </div>
      ) : null}
    </div>
  );
}
