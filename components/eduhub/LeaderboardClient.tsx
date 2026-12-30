"use client";

import { useState } from "react";
import Link from "next/link";
import type { ClassroomSummaryDTO, LeaderboardDTO, LeaderboardRowDTO } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import { Avatar, avatarArt } from "@/components/kertas/Avatar";
import { Board, PAGE, PageHead } from "@/components/kertas/kit";
import { Diorama, Prop } from "@/components/kertas/parts";
import { Loaded, Segmented, StateMessage } from "./ui";
import { PodiumSkeleton, RowsSkeleton } from "./PanelLoading";
import { useT } from "@/components/i18n/LocaleProvider";
import type { Translate } from "@/lib/i18n/translate";
import { localeTag } from "@/lib/i18n/dates";

const PODIUM = [
  { index: 1, isle: "pulauT", push: "mt-9 md:mt-[70px]", size: 50 },
  { index: 0, isle: "pulauK", push: "", size: 58 },
  { index: 2, isle: "pulauP", push: "mt-14 md:mt-[112px]", size: 50 },
] as const;

const nameOf = (t: Translate, row: LeaderboardRowDTO) => (row.isMe ? t("{nickname} (kamu)", { nickname: row.nickname }) : row.nickname);

const MEDAL = ["#FFD23F", "#CFE6FF", "#FFC3A1"];

function Podium({ rows, showGrade }: { rows: LeaderboardRowDTO[]; showGrade: boolean }) {
  const t = useT();
  return (
    <ol data-watch="1" suppressHydrationWarning aria-label={t("Tiga teratas")} className="mx-auto mt-2 flex w-full max-w-[900px] items-start justify-center md:gap-[26px]">
      {PODIUM.map(({ index, isle, push, size }) => {
        const row = rows[index];
        if (!row) return <li key={isle} aria-hidden="true" className="flex-1" />;
        return (
          <li key={isle} className={cn("flex min-w-0 flex-1 flex-col items-center", push)}>
            <Diorama width="100%" ratio="1 / 1.02">
              <Prop name={isle} size={100} x={50} bottom={0} z={-20} />
              <Prop name={avatarArt(row.avatar)} size={size} x={50} bottom={43} z={40} delay={300 + index * 160} />
            </Diorama>
            <div data-board="1" className="k-card relative -mt-[27%] w-[94%] max-w-[210px] !rounded-[24px] px-2 pb-2.5 pt-5 text-center md:px-5 md:pb-3.5 md:pt-8">
              <span className="eh-title absolute -top-5 left-1/2 grid h-[38px] w-[38px] -translate-x-1/2 place-items-center rounded-full border-[5px] border-white text-[19px] !leading-none md:-top-7 md:h-[52px] md:w-[52px] md:text-[27px]" style={{ background: MEDAL[index] }}>
                <span>
                  <span className="sr-only">{t("Urutan")} </span>
                  {row.rank}
                </span>
              </span>
              <div className="eh-title break-words text-[clamp(18px,2.3vw,32px)] !leading-[1.05]">{nameOf(t, row)}</div>
              <div className="font-black">{t("{count} XP", { count: row.xp.toLocaleString(localeTag()) })}</div>
              {showGrade && row.grade ? <div className="text-[15px]">{t("Kelas {grade}", { grade: row.grade })}</div> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Row({ row, showGrade }: { row: LeaderboardRowDTO; showGrade: boolean }) {
  const t = useT();
  return (
    <li
      aria-current={row.isMe ? "true" : undefined}
      className="grid min-h-[66px] grid-cols-[34px_50px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[20px] px-3.5 py-1.5 text-[19px] font-black md:gap-[18px] md:px-6"
      style={row.isMe ? { background: "#FFE48A" } : undefined}
    >
      <span className="eh-title text-[25px]">{row.rank.toLocaleString(localeTag())}</span>
      <Avatar id={row.avatar} size={46} />
      <span className="min-w-0">
        <span className="block break-words leading-tight">{nameOf(t, row)}</span>
        {showGrade && row.grade ? <span className="block text-[15px] font-extrabold">{t("Kelas {grade}", { grade: row.grade })}</span> : null}
      </span>
      <span className="whitespace-nowrap">{t("{count} XP", { count: row.xp.toLocaleString(localeTag()) })}</span>
    </li>
  );
}

function message(t: Translate, board: LeaderboardDTO): string {
  if (!board.visible) return t("Kamu lagi nggak ikut peringkat, jadi namamu nggak tampil di sini.");
  if (!board.me || board.me.xp === 0) return t("Kamu belum punya XP minggu ini. Satu pelajaran aja sudah cukup buat masuk.");
  if (board.me.rank === 1) return t("Kamu di puncak minggu ini!");
  if (board.xpToNext) return t("{xpToNext} XP lagi buat nyamain yang di atasmu.", { xpToNext: board.xpToNext });
  return t("Kamu urutan {count}.", { count: board.me.rank.toLocaleString(localeTag()) });
}

export function LeaderboardClient({ grade }: { grade: number | null }) {
  const t = useT();
  const classes = useApi<ClassroomSummaryDTO[]>("/classes");
  const joined = (classes.data ?? []).filter((item) => item.role === "student" && !item.archivedAt);
  const tabs = [
    ...joined.map((item) => ({ value: item.id, label: item.name })),
    ...(grade ? [{ value: "grade", label: t("Kelas {grade}", { grade }) }] : []),
    { value: "all", label: t("Semua") },
  ];
  const [chosen, setChosen] = useState<string | null>(null);
  const tab = chosen ?? (classes.loading ? null : tabs[0].value);
  const query = tab === null ? null : tab === "all" || tab === "grade" ? `scope=${tab}` : `scope=class&classroomId=${tab}`;
  const board = useApi<LeaderboardDTO>(query ? `/leaderboard?${query}` : null);
  const showGrade = tab === "all";

  return (
    <div className={PAGE}>
      <PageHead title={t("Peringkat minggu ini")} note={t("XP mulai dari nol lagi tiap Senin.")}>
        <Segmented label={t("Peringkat siapa")} value={tab ?? ""} onChange={setChosen} options={tabs} />
      </PageHead>
      <Loaded state={board} loading={t("Lagi hitung XP")} skeleton={<PodiumSkeleton />}>
        {(data) =>
          data.top.length ? (
            <Podium key={tab} rows={data.top.slice(0, 3)} showGrade={showGrade} />
          ) : (
            <Board>
              <StateMessage mood="encourage" title={t("Masih kosong")}>
                {t("Belum ada yang dapat XP minggu ini. Kamu bisa jadi yang pertama.")}
              </StateMessage>
            </Board>
          )
        }
      </Loaded>
      {board.data ? (
        <Board>
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
            <p className="flex-[1_1_260px] text-xl font-black leading-snug">{message(t, board.data)}</p>
            <Link href="/learn" className="eh-btn eh-btn-gold max-md:w-full">
              {t("Cari XP")}
            </Link>
          </div>
          {board.data.top.length > 3 ? (
            <ol start={4} aria-label={t("Urutan berikutnya")}>
              {board.data.top.slice(3).map((row) => (
                <Row key={row.rank} row={row} showGrade={showGrade} />
              ))}
            </ol>
          ) : null}
          {board.data.around.length ? (
            <>
              <div aria-hidden="true" className="flex justify-center gap-[7px] py-3">
                {[0, 1, 2].map((dot) => (
                  <span key={dot} className="h-2.5 w-2.5 rounded-full bg-[#C9BEFF]" />
                ))}
              </div>
              <ol aria-label={t("Di sekitarmu")}>
                {board.data.around.map((row) => (
                  <Row key={row.rank} row={row} showGrade={showGrade} />
                ))}
              </ol>
            </>
          ) : null}
          <p className="mt-4 text-base">
            {t("Yang tampil cuma nama panggilan, kelas, dan XP.")}{" "}
            <Link href="/settings?tab=pengaturan" className="eh-link">
              {board.data.visible ? t("Nggak mau ikut? Matikan di pengaturan") : t("Mau ikut lagi? Nyalakan di pengaturan")}
            </Link>
          </p>
        </Board>
      ) : board.error ? null : (
        <Board>
          <RowsSkeleton />
        </Board>
      )}
    </div>
  );
}
