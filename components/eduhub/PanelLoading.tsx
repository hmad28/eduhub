"use client";

import { useLayoutEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/LocaleProvider";
import { Board, GhostIsle, PAGE, PageHead } from "@/components/kertas/kit";
import { Cut } from "@/components/kertas/parts";
import { Sk, Waiting } from "./ui";

/*
 * Bentuk halaman selama isinya diambil. Yang diganti cuma panel utama: menu, header, dan tab bawah
 * tetap di tempat karena milik kerangkanya. Bagian yang sama juga dipakai <Loaded> di tiap halaman,
 * jadi dari ditekan sampai datanya tampil, bentuknya tidak berubah-ubah.
 */

const times = (count: number, draw: (index: number) => ReactNode) => Array.from({ length: count }, (_, index) => draw(index));

export function ShelfSkeleton() {
  return (
    <div className="eh-on-color grid grid-cols-2 items-start gap-y-9 pt-3 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
      {times(5, (index) => (
        <div key={index} className={index > 1 ? "max-sm:hidden" : undefined}>
          <Sk className="mx-auto aspect-[330/435] w-[min(172px,88%)] !rounded-[14px_24px_24px_14px]" />
          <span aria-hidden="true" className="k-plank" />
          <Sk className="mx-auto mt-4 h-5 w-32 max-w-[80%]" />
          <Sk className="mx-auto mt-2.5 h-6 w-24 !rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-[26px] lg:grid-cols-2">
      {times(count, (index) => (
        <Board key={index}>
          <div className="flex items-center gap-5">
            <Sk className="h-[88px] w-[110px] flex-none !rounded-[50%] md:h-[110px] md:w-[150px]" />
            <span className="flex-1">
              <Sk className="h-6 w-4/5" />
              <Sk className="mt-2.5 h-4 w-3/5" />
              <Sk className="mt-3 h-3.5 !rounded-full" />
            </span>
          </div>
          <Sk className="mt-[18px] h-[54px] !rounded-full" />
        </Board>
      ))}
    </div>
  );
}

export function RowsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-1">
      {times(count, (index) => (
        <div key={index} className="flex min-h-[66px] items-center gap-3.5 px-3.5">
          <Sk className="h-6 w-6" />
          <Sk className="h-[46px] w-[46px] !rounded-full" />
          <Sk className={cn("h-5", index % 2 ? "w-28" : "w-40")} />
          <Sk className="ml-auto h-5 w-16" />
        </div>
      ))}
    </div>
  );
}

export function PodiumSkeleton() {
  return (
    <div className="eh-on-color mx-auto mt-2 flex w-full max-w-[900px] items-start justify-center gap-2 md:gap-[26px]">
      {["mt-9 md:mt-[70px]", "", "mt-14 md:mt-[112px]"].map((push) => (
        <div key={push} className={cn("flex min-w-0 flex-1 flex-col items-center", push)}>
          <Sk className="aspect-square w-1/2 !rounded-full" />
          <div className="mt-2 w-full">
            <GhostIsle />
          </div>
          <Sk className="mt-3 h-6 w-20 max-w-full" />
        </div>
      ))}
    </div>
  );
}

export function TasksSkeleton() {
  return (
    <div>
      <Sk className="mb-7 h-9 w-64 max-w-full" />
      <div className="grid gap-[26px] sm:grid-cols-2 xl:grid-cols-3">
        {times(3, (index) => (
          <Board key={index} className={cn("!pt-[34px]", index && "max-sm:hidden")}>
            <Sk className="h-7 w-4/5" />
            <Sk className="mt-12 h-4 w-2/5" />
            <Sk className="mt-3 h-3.5 !rounded-full" />
            <Sk className="mt-[18px] h-[54px] !rounded-full" />
          </Board>
        ))}
      </div>
    </div>
  );
}

export function ClassesSkeleton() {
  return (
    <div className="eh-on-color flex flex-col gap-[30px]">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex-1">
          <Sk className="h-[72px] w-72 max-w-full" />
          <Sk className="mt-4 h-5 w-60 max-w-full" />
          <Sk className="mt-6 h-[54px] w-72 max-w-full !rounded-full" />
        </div>
        <div className="mx-auto w-[min(330px,84vw)] lg:w-[min(470px,38vw)]">
          <GhostIsle />
        </div>
      </div>
      <TasksSkeleton />
    </div>
  );
}

export function WeekSkeleton() {
  return (
    <div>
      <Sk className="h-7 w-36" />
      <Sk className="mt-3 h-4 w-56 max-w-full" />
      <div className="mt-6 flex h-[150px] items-end gap-3">
        {[40, 90, 65, 120, 50, 80, 30].map((height) => (
          <Sk key={height} className="flex-1" style={{ height }} />
        ))}
      </div>
    </div>
  );
}

export function LinesSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-5">
      {times(count, (index) => (
        <div key={index}>
          <Sk className={cn("h-4", index % 2 ? "w-2/5" : "w-3/5")} />
          <Sk className="mt-2.5 h-3.5 !rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function SettingRowsSkeleton() {
  return (
    <div>
      {times(4, (index) => (
        <div key={index} className="flex items-center justify-between gap-5 border-t-[3px] border-[#EFE8D6] py-[18px]">
          <span className="flex-1">
            <Sk className="h-5 w-32" />
            <Sk className="mt-2 h-4 w-52 max-w-full" />
          </span>
          <Sk className="h-11 w-[74px] flex-none !rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** Setinggi sisa layar di laptop, sama seperti panel superadmin yang asli. */
export function StatsSkeleton() {
  const card = "rounded-[22px] bg-white p-4 shadow-[0_5px_0_rgb(94_52_8/.16)]";
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {times(6, (index) => (
          <div key={index} className={card}>
            <Sk className="h-4 w-20 max-w-full" />
            <Sk className="mt-2.5 h-7 w-14" />
            <Sk className="mt-2.5 h-4 w-24 max-w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-3 lg:flex-1 lg:grid-cols-4 lg:grid-rows-2">
        {times(7, (index) => (
          <div key={index} className={cn(card, "min-h-[230px]", index === 0 && "lg:col-span-2")}>
            <Sk className="h-5 w-32 max-w-full" />
            <Sk className="mt-4 h-[70%] !rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminSkeleton() {
  return (
    <div className="md:flex">
      <div className="k-side sticky top-0 hidden h-dvh !w-[236px] pt-[22px] md:block">
        <span className="ml-5 block h-11 w-[132px] rounded-full bg-white" />
        {times(5, (index) => (
          <span key={index} className={cn("ml-5 block h-[52px] rounded-l-[17px]", index ? "mt-1.5 bg-white/10" : "mt-5 bg-[#FFF3DC]")} />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 bg-[#FFF3DC] px-5 py-4 md:h-dvh md:px-6">
        <div className="flex items-center justify-between gap-4">
          <Sk className="h-8 w-36 max-md:hidden" />
          <Sk className="h-12 w-64 !rounded-full max-md:w-full" />
        </div>
        <StatsSkeleton />
      </div>
    </div>
  );
}

export function MapSkeleton() {
  return (
    <div className={cn(PAGE, "eh-on-color xl:!grid xl:grid-cols-[minmax(0,1fr)_326px] xl:!gap-x-[34px]")}>
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex justify-between gap-3">
          <Sk className="h-12 w-36 !rounded-full max-md:hidden" />
          <Sk className="h-[60px] w-full !rounded-full md:w-44" />
        </div>
        <Sk className="h-[132px] !rounded-[30px]" />
        <div className="mt-5 flex flex-col gap-24">
          {["md:ml-[4%]", "md:ml-[42%]", "md:ml-[8%]"].map((side, index) => (
            <div key={index} className={cn("mx-auto w-[300px] md:mx-0 md:w-[min(400px,55%)]", side)}>
              <GhostIsle delay={index * 0.35} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-6 max-xl:hidden">
        <Sk className="h-[220px] !rounded-[30px]" />
        <Sk className="h-[180px] !rounded-[30px]" />
      </div>
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="eh-on-color flex h-full flex-col">
      <div className="flex items-center gap-4 pb-3">
        <Sk className="h-12 w-28 !rounded-full" />
        <Sk className="h-9 w-56 max-w-[50%]" />
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-3 overflow-hidden py-4">
        {["w-3/5", "w-2/5", "ml-auto w-1/2", "w-1/2", "ml-auto w-1/3"].map((shape, index) => (
          <Sk key={index} className={cn("h-16 flex-none !rounded-[22px]", shape)} />
        ))}
      </div>
      <Sk className="h-[84px] flex-none !rounded-[36px]" />
    </div>
  );
}

export function FocusSkeleton() {
  return (
    <div className="eh-on-color flex min-h-dvh w-full flex-1 flex-col">
      <div className="flex items-center gap-3 px-4 pt-4 md:gap-6 md:px-[60px] md:pt-[30px]">
        <Sk className="h-12 w-24 flex-none !rounded-full" />
        <Sk className="h-6 flex-1 !rounded-full" />
        <Sk className="h-12 w-20 flex-none !rounded-full" />
      </div>
      <div className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col justify-center gap-[18px] px-[18px] pb-24 pt-6 md:gap-[30px] md:px-10">
        <div className="flex items-end gap-2 md:gap-[26px]">
          <div className="w-[104px] flex-none md:w-[210px]">
            <Cut name="r_jalan" width="100%" className="eh-hop" />
          </div>
          <Sk className="h-[130px] flex-1 !rounded-[34px] md:h-[180px]" />
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 md:gap-5">
          {times(4, (index) => (
            <Sk key={index} className="h-[70px] !rounded-[20px] md:h-[98px]" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ExamListSkeleton() {
  return (
    <div className="flex flex-col">
      {times(6, (index) => (
        <div key={index} className="flex min-h-[72px] items-center gap-4 border-t-[3px] border-[#EFE8D6]">
          <Sk className="h-10 w-10 flex-none !rounded-full" />
          <Sk className={cn("h-5", index % 2 ? "w-3/5" : "w-2/5")} />
        </div>
      ))}
    </div>
  );
}

export function ResultSkeleton() {
  return (
    <div className="eh-on-color flex flex-col gap-6">
      <div className="flex flex-col items-center gap-6 lg:flex-row lg:justify-between">
        <div className="flex items-center gap-6">
          <Sk className="h-[150px] w-[150px] -rotate-6 !rounded-[30px]" />
          <Sk className="h-14 w-40 md:w-72" />
        </div>
        <div className="w-[min(330px,84vw)] lg:w-[min(430px,34vw)]">
          <GhostIsle />
        </div>
      </div>
      <Sk className="h-[100px] !rounded-[30px]" />
      <Board>
        <ExamListSkeleton />
      </Board>
    </div>
  );
}

function HomePanel() {
  const t = useT();
  return (
    <div className="eh-on-color mx-auto flex max-w-[1300px] flex-col gap-6 px-[18px] pb-10 pt-[18px] md:gap-[30px] md:px-[clamp(24px,3.75vw,54px)] md:pt-[34px]">
      <div className="flex flex-col items-center gap-3.5 text-center">
        <Cut name="r_jalan" width={150} className="eh-hop" />
        <h1 className="eh-title text-[clamp(32px,3.75vw,54px)] !leading-none">{t("Sebentar, lagi buka halamannya")}</h1>
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-x-[18px] gap-y-6 md:gap-x-6 md:gap-y-9">
        {times(8, (index) => (
          <div key={index} className="w-[calc(50%-9px)] max-w-[158px] xl:w-[204px] xl:max-w-none">
            <GhostIsle delay={index * 0.35} />
            <Sk className="mx-auto mt-3.5 h-[18px] w-[70%] !rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function LibraryPanel() {
  const t = useT();
  return (
    <div className={PAGE}>
      <PageHead title={t("Pustakamu")} note={t("Materimu sendiri. Cuma kamu yang bisa lihat.")} />
      <ShelfSkeleton />
      <h2 className="eh-title mt-2 text-[30px] md:text-[40px]">{t("Petualanganmu")}</h2>
      <CardsSkeleton />
    </div>
  );
}

function LeaderboardPanel() {
  const t = useT();
  return (
    <div className={PAGE}>
      <PageHead title={t("Peringkat minggu ini")} note={t("XP mulai dari nol lagi tiap Senin.")} />
      <PodiumSkeleton />
      <Board>
        <RowsSkeleton />
      </Board>
    </div>
  );
}

function ClassesPanel() {
  return (
    <div className={PAGE}>
      <ClassesSkeleton />
    </div>
  );
}

function ProfilePanel() {
  return (
    <div className={cn(PAGE, "eh-on-color")}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex-1">
          <Sk className="h-[72px] w-72 max-w-full" />
          <Sk className="mt-4 h-5 w-52 max-w-full" />
          <Sk className="mt-5 h-[82px] w-[440px] max-w-full !rounded-[30px]" />
          <Sk className="mt-6 h-[54px] w-[340px] max-w-full !rounded-full" />
        </div>
        <div className="mx-auto w-[min(340px,86vw)] lg:w-[min(480px,38vw)]">
          <GhostIsle />
        </div>
      </div>
      <div className="grid gap-[26px] lg:grid-cols-2">
        <Sk className="h-[330px] !rounded-[30px]" />
        <Sk className="h-[330px] !rounded-[30px]" />
      </div>
    </div>
  );
}

function SubjectPanel() {
  return (
    <div className={cn(PAGE, "eh-on-color")}>
      <Sk className="h-12 w-36 !rounded-full" />
      <div className="flex gap-2 overflow-hidden md:flex-wrap">
        {times(8, (index) => (
          <Sk key={index} className="h-[50px] w-[120px] flex-none !rounded-[20px] md:h-14" />
        ))}
      </div>
      <Sk className="h-[130px] !rounded-[30px]" />
      <div className="flex flex-wrap justify-center gap-5 lg:justify-start">
        {times(4, (index) => (
          <div key={index} className="w-[calc(50%-10px)] max-w-[158px] xl:w-[222px] xl:max-w-none">
            <GhostIsle delay={index * 0.35} />
          </div>
        ))}
      </div>
    </div>
  );
}

function ExamSetupPanel() {
  const t = useT();
  return (
    <div className={PAGE}>
      <PageHead title={t("Latihan ujian")} note={t("Latihan soal ulangan, sesuai kelas dan semestermu.")} />
      <div className="grid items-start gap-[30px] lg:grid-cols-[minmax(0,1.72fr)_minmax(0,1fr)]">
        <Board className="flex flex-col gap-6 md:!p-[34px]">
          <Sk className="h-14 !rounded-[18px]" />
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:gap-3.5">
            {times(8, (index) => (
              <Sk key={index} className="h-[104px] !rounded-[20px]" />
            ))}
          </div>
          <Sk className="h-[60px] w-2/3 !rounded-full" />
        </Board>
        <Board className="max-lg:hidden">
          <Sk className="h-9 w-32" />
          <Sk className="mt-3 h-4 w-44" />
          <Sk className="mt-8 h-40" />
          <Sk className="mt-8 h-[60px] !rounded-full" />
        </Board>
      </div>
    </div>
  );
}

export function StudioSkeleton() {
  return (
    <div className="grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
      {times(3, (index) => (
        <Board key={index}>
          <Sk className="h-7 w-3/5" />
          <Sk className="mt-3 h-4 w-2/5" />
        </Board>
      ))}
    </div>
  );
}

export function StudioRowsSkeleton() {
  return (
    <div>
      {times(3, (index) => (
        <div key={index} className="flex items-center gap-4 border-t-[3px] border-[#EFE8D6] py-4 first:border-0">
          <Sk className="h-14 w-[88px] flex-none !rounded-[50%]" />
          <span className="flex-1">
            <Sk className="h-5 w-3/5" />
            <Sk className="mt-2.5 h-4 w-2/5" />
          </span>
          <Sk className="h-11 w-20 flex-none !rounded-2xl" />
        </div>
      ))}
    </div>
  );
}

export function WorkSkeleton() {
  return (
    <div className="flex flex-col gap-[26px]">
      <Sk className="h-16 w-80 max-w-full" />
      <Sk className="h-[130px] !rounded-[30px]" />
      <Board>
        <StudioRowsSkeleton />
      </Board>
    </div>
  );
}

const PANELS: [RegExp, () => ReactNode][] = [
  [/^\/learn$/, HomePanel],
  [/^\/learn\/library/, LibraryPanel],
  [/^\/learn\/leaderboard/, LeaderboardPanel],
  [/^\/learn\/classes$/, ClassesPanel],
  [/^\/learn\/classes\/[^/]+\/chat/, () => <div className="mx-auto h-[calc(100dvh-var(--bars,0px))] max-w-[1300px] px-3.5 py-3.5 md:h-dvh md:px-[clamp(24px,3.75vw,54px)] md:py-8"><ChatSkeleton /></div>],
  [/^\/learn\/subjects\//, SubjectPanel],
  [/^\/learn\/adventures\/[^/]+$/, MapSkeleton],
  [/^\/learn\//, () => <div className="bg-[#3D97FF]"><FocusSkeleton /></div>],
  [/^\/settings/, ProfilePanel],
  [/^\/exam\/result/, () => <div className={PAGE}><ResultSkeleton /></div>],
  [/^\/exam/, ExamSetupPanel],
  [/^\/teacher\/classes\/[^/]+\/chat/, () => <div className="h-[calc(100dvh-var(--bars,0px))] max-md:-mb-10 max-md:-mt-6 max-md:py-3 md:-mb-[60px] md:-mt-[10px] md:h-[calc(100dvh-120px)]"><ChatSkeleton /></div>],
  [/^\/teacher$/, () => <div className="flex flex-col gap-[26px]"><Sk className="h-[100px] w-80 max-md:hidden" /><StudioSkeleton /><Board><StudioRowsSkeleton /></Board></div>],
  [/^\/admin/, AdminSkeleton],
];

const useIsomorphicLayoutEffect = typeof window === "undefined" ? () => {} : useLayoutEffect;

/** Dipakai semua loading.tsx di dalam kerangka. Bentuknya mengikuti alamat yang dituju. */
export function PanelLoading() {
  const pathname = usePathname() ?? "";
  const Panel = PANELS.find(([pattern]) => pattern.test(pathname))?.[1] ?? WorkSkeleton;
  // Next baru menggulir ke atas setelah halamannya datang. Tanpa ini, yang kelihatan duluan bagian tengahnya.
  useIsomorphicLayoutEffect(() => {
    if (document.readyState === "complete") window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return (
    <Waiting>
      <Panel />
    </Waiting>
  );
}
