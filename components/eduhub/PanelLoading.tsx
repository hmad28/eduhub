"use client";

import { useLayoutEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useT } from "@/components/i18n/LocaleProvider";
import { Cloud, Sk, Waiting } from "./ui";

/*
 * Bentuk halaman selama isinya diambil. Yang diganti cuma panel utama: menu, header, dan tab bawah
 * tetap di tempat karena milik kerangkanya. Bagian yang sama juga dipakai <Loaded> di tiap halaman,
 * jadi dari ditekan sampai datanya tampil, bentuknya tidak berubah-ubah.
 */

const times = (count: number, draw: (index: number) => ReactNode) => Array.from({ length: count }, (_, index) => draw(index));

// Di HP judulnya sudah ada di bilah atas.
const H1 = "eh-title text-[clamp(34px,4.4vw,48px)] max-md:sr-only";

export function ShelfSkeleton() {
  return (
    <div className="grid grid-cols-2 items-start gap-y-10 overflow-x-clip pt-3.5 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
      {times(4, (index) => (
        <div key={index} className={cn("relative flex flex-col items-center px-2", index > 1 && "max-sm:hidden")}>
          <span aria-hidden="true" className="eh-shelf" />
          <span className="flex h-[208px] items-end">
            <Sk className="h-[192px] w-[146px] !rounded-[7px_16px_16px_7px]" />
          </span>
          <Sk className="mt-10 h-5 w-32" />
          <Sk className="mt-2.5 h-4 w-24" />
        </div>
      ))}
    </div>
  );
}

export function CardsSkeleton({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2", className)}>
      {times(count, (index) => (
        <div key={index} className="flex items-center gap-4 rounded-3xl border-[2.5px] border-[#ECEDF5] p-4">
          <Sk className="h-[70px] w-[104px] flex-none !rounded-2xl" />
          <span className="flex-1">
            <Sk className="h-5 w-4/5" />
            <Sk className="mt-2.5 h-4 w-3/5" />
            <Sk className="mt-3 h-2.5 !rounded-full" />
          </span>
        </div>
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
    <div className="eh-on-color mx-auto flex w-full max-w-[700px] items-start gap-[clamp(4px,2vw,22px)]">
      {["pt-11", "", "pt-[74px]"].map((push) => (
        <div key={push} className={cn("flex min-w-0 flex-1 flex-col items-center", push)}>
          <Sk className="h-[clamp(52px,7.4vw,76px)] w-[clamp(52px,7.4vw,76px)] !rounded-full" />
          <Sk className="mt-2 h-[clamp(56px,10vw,104px)] w-full max-w-[200px] !rounded-[50%]" />
          <Sk className="mt-4 h-5 w-20 max-w-full" />
          <Sk className="mt-2 h-4 w-14" />
        </div>
      ))}
    </div>
  );
}

export function TasksSkeleton() {
  return (
    <div>
      <Sk className="mb-6 h-7 w-44" />
      <div className="flex flex-col gap-[26px]">
        {times(3, (index) => (
          <div key={index} className="flex items-center gap-[18px]">
            <Sk className="h-14 w-16 flex-none !rounded-[50%]" />
            <span className="flex-1">
              <Sk className="h-5 w-3/5" />
              <Sk className="mt-2.5 h-4 w-2/5" />
            </span>
            <Sk className="h-11 w-24 flex-none !rounded-2xl max-sm:hidden" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ClassesSkeleton() {
  return (
    <div className="flex flex-col gap-[26px]">
      <div>
        <Sk className="h-8 w-36" />
        <Sk className="mt-5 h-[84px] w-[260px] max-w-full !rounded-[20px]" />
      </div>
      <Sk className="h-[76px] !rounded-3xl" />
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
        <div key={index} className="flex items-center justify-between gap-5 border-b-2 border-[#ECEDF5] py-[21px]">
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
  const card = "rounded-[18px] border-[1.5px] border-[#DADBEA] bg-white p-4";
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
      <div className="hidden h-dvh w-[232px] flex-none border-r-[1.5px] border-[#DADBEA] bg-white px-4 pt-5 md:block">
        <Sk className="ml-3 h-9 w-28" />
        {times(5, (index) => (
          <Sk key={index} className={cn("h-[46px] !rounded-2xl", index ? "mt-2.5" : "mt-7")} />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3 bg-[#F7F7FC] px-5 py-4 md:h-dvh md:px-6">
        <div className="flex items-center justify-between gap-4">
          <Sk className="h-8 w-36 max-md:hidden" />
          <Sk className="h-12 w-64 !rounded-[14px] max-md:w-full" />
        </div>
        <StatsSkeleton />
      </div>
    </div>
  );
}

export function MapSkeleton() {
  return (
    <div className="xl:flex">
      <div className="eh-on-color eh-panel min-w-0 flex-1 bg-[#BFE6FF] px-5 pt-5">
        <div className="flex justify-between gap-3 max-md:hidden">
          <Sk className="h-[46px] w-36 !rounded-full" />
          <Sk className="h-[46px] w-36 !rounded-2xl" />
        </div>
        <Sk className="mt-3.5 h-[104px] !rounded-[22px]" />
        <div className="mx-auto mt-10 flex max-w-[492px] flex-col gap-10">
          {["", "ml-auto", ""].map((side, index) => (
            <div key={index} className={cn("flex w-[72%] flex-col items-center", side)}>
              <Sk className="h-6 w-40" />
              <Sk className="mt-3 h-[150px] w-full !rounded-[50%]" />
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-[18px] px-5 py-6 xl:w-[330px] xl:flex-none">
        <Sk className="h-[132px] !rounded-[22px]" />
        <Sk className="h-[260px] !rounded-[22px]" />
      </div>
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b-[2.5px] border-[#ECEDF5] pb-3 pt-1">
        <Sk className="h-11 w-11 !rounded-full" />
        <span>
          <Sk className="h-6 w-48" />
          <Sk className="mt-2 h-4 w-36" />
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-3 overflow-hidden py-4">
        {["w-3/5", "w-2/5", "ml-auto w-1/2", "w-1/2", "ml-auto w-1/3"].map((shape, index) => (
          <Sk key={index} className={cn("h-14 flex-none !rounded-[20px]", shape)} />
        ))}
      </div>
      <div className="flex gap-3 border-t-[2.5px] border-[#ECEDF5] pt-3">
        <Sk className="h-14 flex-1 !rounded-2xl" />
        <Sk className="h-14 w-14 !rounded-2xl" />
      </div>
    </div>
  );
}

/** Halaman satu tugas: kepala dan tombol bawahnya diam, tengahnya menunggu soal atau formulir. */
export function FocusSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <div className="mx-auto flex w-full max-w-[980px] items-center gap-4 px-5 pb-2 pt-6">
        <Sk className="h-11 w-11 flex-none !rounded-[14px]" />
        <Sk className="h-5 flex-1 !rounded-full" />
        <Sk className="h-5 w-12 flex-none" />
      </div>
      <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center gap-6 px-5 pb-9 pt-5">
        <div className="flex items-end gap-3.5">
          <Sk className="h-[112px] w-[clamp(84px,22vw,112px)] flex-none !rounded-[40%]" />
          <Sk className="mb-6 h-[84px] flex-1 !rounded-[22px]" />
        </div>
        {times(4, (index) => (
          <Sk key={index} className="h-[62px] !rounded-[18px]" />
        ))}
      </div>
      <div className="border-t-[2.5px] border-[#DADBEA]">
        <div className="mx-auto flex max-w-[720px] justify-end px-5 pb-6 pt-4">
          <Sk className="h-[58px] w-full !rounded-[18px] sm:w-[240px]" />
        </div>
      </div>
    </div>
  );
}

export function ExamListSkeleton() {
  return (
    <div className="flex flex-col">
      {times(6, (index) => (
        <div key={index} className="flex min-h-[72px] items-center gap-4 border-b-2 border-[#ECEDF5]">
          <Sk className="h-10 w-10 flex-none !rounded-full" />
          <Sk className={cn("h-5", index % 2 ? "w-3/5" : "w-2/5")} />
        </div>
      ))}
    </div>
  );
}

export function ResultSkeleton() {
  return (
    <div className="bg-white">
      <div className="eh-on-color bg-[#6346D9] px-5 pb-[76px] pt-16">
        <div className="mx-auto flex max-w-[924px] flex-wrap items-center justify-center gap-x-12 gap-y-6 opacity-40">
          <Sk className="h-[180px] w-[180px] !rounded-full" />
          <span className="flex flex-col gap-3">
            <Sk className="h-11 w-72 max-w-full" />
            <Sk className="h-5 w-56" />
            <Sk className="mt-2 h-14 w-48 !rounded-[17px]" />
          </span>
        </div>
      </div>
      <div className="mx-auto max-w-[980px] px-5 pt-14 md:px-7">
        <Sk className="mb-5 h-8 w-44" />
        <ExamListSkeleton />
      </div>
    </div>
  );
}

function Sky({ children }: { children: ReactNode }) {
  return (
    <div className="eh-on-color relative eh-panel overflow-clip bg-[#C4E7FF]">
      <Cloud className="left-[42%] top-11 w-32" />
      <Cloud className="right-[3%] top-[520px] w-40" delay={5} />
      <div className="relative mx-auto flex max-w-[980px] flex-col gap-7 px-5 pb-10 pt-5 max-md:gap-5 md:px-6 md:pb-16 md:pt-8">{children}</div>
    </div>
  );
}

function HomePanel() {
  const t = useT();
  return (
    <Sky>
      <div className="flex items-center justify-between gap-x-4 md:flex-wrap md:gap-x-5 md:gap-y-3.5">
        <h1 className="eh-title text-[clamp(26px,4vw,44px)]">{t("Mau belajar apa hari ini?")}</h1>
        <Sk className="h-[46px] w-[122px] flex-none !rounded-2xl md:w-40" />
      </div>
      <Sk className="h-[188px] !rounded-[26px] md:h-[133px]" />
      <div className="grid grid-cols-2 gap-3 md:hidden">
        <Sk className="h-[64px] !rounded-[20px]" />
        <Sk className="h-[64px] !rounded-[20px]" />
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-5 md:gap-y-7 md:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] md:gap-x-5">
        {times(8, (index) => (
          <div key={index} className="flex flex-col items-center p-1">
            <span className="flex h-[124px] w-full items-center justify-center md:h-[161px]">
              <Sk className="h-[62%] w-[86%] max-w-[180px] !rounded-[50%]" />
            </span>
            <Sk className="mt-1 h-5 w-28 max-w-full" />
            <Sk className="mb-[15px] mt-2.5 h-4 w-16" />
          </div>
        ))}
      </div>
    </Sky>
  );
}

function LibraryPanel() {
  const t = useT();
  return (
    <div className="mx-auto flex max-w-[940px] flex-col gap-6 px-5 pb-14 pt-4 md:px-7 md:pt-8">
      <div>
        <h1 className={H1}>{t("Pustaka")}</h1>
        <p className="text-[#4A4C66]">{t("Materimu sendiri. Cuma kamu yang bisa lihat.")}</p>
      </div>
      <ShelfSkeleton />
      <h2 className="eh-title mt-4 text-[30px]">{t("Petualanganmu")}</h2>
      <CardsSkeleton />
    </div>
  );
}

function LeaderboardPanel() {
  const t = useT();
  return (
    <div>
      <div className="bg-[#C4E7FF]">
        <div className="mx-auto flex max-w-[860px] flex-col gap-6 px-5 pb-7 pt-4 max-md:gap-4 md:px-7 md:pt-8">
          <div className="eh-on-color flex flex-wrap items-center justify-between gap-x-5 gap-y-3.5">
            <div className="max-md:order-last max-md:w-full max-md:text-center">
              <h1 className={H1}>{t("Peringkat")}</h1>
              <p className="text-[#2D4256]">{t("XP minggu ini. Mulai dari nol lagi hari Senin.")}</p>
            </div>
            <Sk className="h-[56px] w-full !rounded-[18px] md:h-[58px] md:w-[240px]" />
          </div>
          <PodiumSkeleton />
        </div>
      </div>
      <div className="mx-auto max-w-[760px] px-5 pb-14 pt-[26px] md:px-7">
        <RowsSkeleton />
      </div>
    </div>
  );
}

function ClassesPanel() {
  return (
    <div>
      <div className="bg-[#C4E7FF] max-md:hidden">
        <div className="eh-on-color mx-auto flex min-h-[475px] max-w-[940px] flex-wrap-reverse content-center items-center justify-center md:min-h-[249px] gap-x-10 gap-y-4 px-5 pb-5 pt-8 md:px-7">
          <div className="flex-[1_1_320px]">
            <Sk className="h-10 w-64 max-w-full" />
            <Sk className="mt-3 h-4 w-48" />
            <Sk className="mt-5 h-14 max-w-[420px] !rounded-2xl" />
          </div>
          <Sk className="h-[170px] w-[min(260px,70%)] !rounded-[50%]" />
        </div>
      </div>
      <div className="mx-auto max-w-[940px] px-5 pb-10 pt-5 md:px-7 md:pb-14 md:pt-8">
        <ClassesSkeleton />
      </div>
    </div>
  );
}

function ProfilePanel() {
  return (
    <div>
      <div className="bg-[#C4E7FF]">
        <div className="eh-on-color mx-auto flex max-w-[940px] flex-wrap items-center gap-x-9 gap-y-3 px-5 pb-7 pt-7 max-md:gap-x-4 max-md:gap-y-1 max-md:pb-5 max-md:pt-8 md:px-7">
          <Sk className="h-[88px] w-[132px] !rounded-[50%] md:h-[181px] md:w-[270px]" />
          <div className="min-w-0 max-md:contents md:flex-[1_1_300px]">
            <span className="max-md:flex-1">
              <Sk className="h-8 w-32 max-w-full md:h-12 md:w-60" />
              <Sk className="mt-3.5 h-4 w-40 max-w-full" />
            </span>
            <Sk className="mt-[18px] h-[76px] w-full !rounded-[20px] md:h-[85px] md:max-w-[430px]" />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[940px] px-5 pb-14 pt-3 md:px-7 md:pt-7">
        <Sk className="mb-5 h-[56px] w-full md:mb-7 md:h-[58px] md:w-[340px] max-w-full !rounded-[18px]" />
        <div className="grid gap-x-12 gap-y-9 lg:grid-cols-2">
          <WeekSkeleton />
          <LinesSkeleton count={4} />
        </div>
      </div>
    </div>
  );
}

function SubjectPanel() {
  return (
    <div>
      <div className="flex gap-2.5 overflow-hidden px-5 py-3.5 max-md:gap-2 max-md:py-2.5 md:px-6">
        {times(8, (index) => (
          <Sk key={index} className="h-12 w-[120px] flex-none !rounded-full md:h-[58px] md:w-[150px] md:!rounded-[18px]" />
        ))}
      </div>
      <Sk className="mx-5 mt-1 h-[94px] !rounded-3xl md:!rounded-[30px] md:mx-6 md:h-[196px]" />
      <div className="mx-auto flex max-w-[820px] flex-col gap-4 px-5 pb-10 pt-4 md:px-6 md:pt-[26px]">
        <Sk className="mb-1 h-[56px] w-full md:mb-2 md:h-[58px] md:w-[240px] !rounded-[18px]" />
        {times(5, (index) => (
          <div key={index} className="flex items-center gap-[18px]">
            <Sk className="h-14 w-16 flex-none !rounded-[50%]" />
            <Sk className="h-[80px] flex-1 !rounded-[22px]" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ExamSetupPanel() {
  const t = useT();
  return (
    <div className="mx-auto max-w-[1080px] px-5 pb-16 pt-4 md:px-7 md:pt-6">
      <h1 className={H1}>{t("Latihan ujian")}</h1>
      <p className="text-[#4A4C66]">{t("Latihan soal ulangan, sesuai kelas dan semestermu.")}</p>
      <div className="mt-7 flex flex-wrap items-start max-md:mt-5 gap-x-14 gap-y-10">
        <div className="flex min-w-0 flex-[999_1_460px] flex-col gap-8">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-5">
            <span className="max-md:w-full">
              <Sk className="mb-5 mt-1 h-6 w-20" />
              <Sk className="h-[56px] w-full !rounded-2xl md:w-[200px]" />
            </span>
            <Sk className="h-[56px] w-full !rounded-[18px] md:h-[58px] md:w-[272px]" />
          </div>
          <div className="grid grid-cols-3 gap-3 pt-11">
            {times(9, (index) => (
              <Sk key={index} className="h-[104px] !rounded-[20px]" />
            ))}
          </div>
        </div>
        <Sk className="mx-auto max-md:hidden h-[598px] w-full max-w-[420px] flex-[1_1_300px] !rounded-[20px]" />
      </div>
    </div>
  );
}

export function StudioSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {times(3, (index) => (
        <div key={index} className="rounded-3xl border-[2.5px] border-[#ECEDF5] px-6 py-6">
          <Sk className="h-6 w-3/5" />
          <Sk className="mt-3 h-4 w-2/5" />
        </div>
      ))}
    </div>
  );
}

export function StudioRowsSkeleton() {
  return (
    <div>
      {times(3, (index) => (
        <div key={index} className="flex items-center gap-4 border-b-2 border-[#ECEDF5] py-4">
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

/** Kelas guru dan tinjau draf: judul, satu kotak kendali, lalu daftar. */
export function WorkSkeleton() {
  return (
    <div className="flex flex-col gap-9">
      <div>
        <Sk className="h-4 w-28" />
        <Sk className="mt-4 h-11 w-80 max-w-full" />
        <Sk className="mt-3 h-4 w-32" />
      </div>
      <Sk className="h-[120px] !rounded-[28px]" />
      <StudioRowsSkeleton />
    </div>
  );
}

const PANELS: [RegExp, () => ReactNode][] = [
  [/^\/learn$/, HomePanel],
  [/^\/learn\/library/, LibraryPanel],
  [/^\/learn\/leaderboard/, LeaderboardPanel],
  [/^\/learn\/classes$/, ClassesPanel],
  [/^\/learn\/classes\/[^/]+\/chat/, () => <div className="mx-auto h-[calc(100dvh-var(--bars,0px))] max-w-[940px] px-4 py-3 md:h-dvh md:px-7 md:py-6"><ChatSkeleton /></div>],
  [/^\/learn\/subjects\//, SubjectPanel],
  [/^\/learn\/adventures\/[^/]+$/, MapSkeleton],
  [/^\/learn\//, FocusSkeleton],
  [/^\/settings/, ProfilePanel],
  [/^\/exam\/result/, ResultSkeleton],
  [/^\/exam/, ExamSetupPanel],
  [/^\/teacher\/classes\/[^/]+\/chat/, () => <div className="h-[calc(100dvh-var(--bars,0px))] max-md:-mb-10 max-md:-mt-4 max-md:py-3 md:-mb-14 md:-mt-6 md:h-[calc(100dvh-90px)]"><ChatSkeleton /></div>],
  [/^\/teacher$/, () => <div className="flex flex-col gap-9"><Sk className="h-11 w-60 max-md:hidden" /><StudioSkeleton /><StudioRowsSkeleton /></div>],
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
