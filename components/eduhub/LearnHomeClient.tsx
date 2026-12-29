"use client";

import Link from "next/link";
import { ChevronDown, FileText, Plus } from "lucide-react";
import type { SubjectWithCount } from "@/lib/curriculum";
import type { LearningContextSummaryDTO } from "@/types/eduhub";
import { useApi } from "./api";
import { EnergyPill } from "./Energy";
import { SaveCard } from "./guest";
import { RewardPills } from "./RewardPill";
import { useViewer } from "./Viewer";
import { Art, Cloud, Fox, Meter, Sk, Waiting } from "./ui";
import { findChapterContext } from "@/lib/chapter-progress";
import { useT } from "@/components/i18n/LocaleProvider";

const SHORTCUT = "flex min-h-[64px] items-center gap-2.5 rounded-[20px] bg-white px-3 py-2.5 font-black leading-tight transition-[scale] active:scale-[.97]";

function ContinueCard() {
  const t = useT();
  const { data, error, loading, reload } = useApi<LearningContextSummaryDTO[]>("/learning-contexts");
  if (loading) {
    return (
      <Waiting label={t("Memuat petualangan terakhir")} className="eh-on-color">
        <Sk className="h-[188px] !rounded-[26px] md:h-[133px]" />
      </Waiting>
    );
  }
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[26px] bg-white px-6 py-4">
        <span>{t("Petualangan terakhirmu belum berhasil dibuka. {error}", { error })}</span>
        <button type="button" onClick={reload} className="eh-btn eh-btn-white eh-btn-sm">
          {t("Coba lagi")}
        </button>
      </div>
    );
  }
  const active = data?.find((item) => !item.completedAt);
  return (
    <section
      aria-label={active ? t("Lanjutkan") : t("Mulai petualangan")}
      className="eh-wiggle flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[26px] border-[2.5px] border-[#24243A] bg-[#6346D9] px-6 py-5 max-md:gap-x-4 max-md:gap-y-3.5 max-md:px-4 max-md:py-4 text-white shadow-[0_6px_0_#24243A]"
    >
      <div className="w-[72px] flex-none">
        <Fox mood={active ? "walk" : "explore"} />
      </div>
      <div className="min-w-0 flex-[1_1_180px]">
        <div className="font-extrabold text-[#E2DBFF]">
          {active ? (active.classroomName ? t("Dari {classroomName}", { classroomName: active.classroomName }) : t("Lanjutkan petualanganmu")) : t("Punya catatan atau topik sendiri?")}
        </div>
        <h2 className="eh-title text-[clamp(22px,3vw,31px)]">{active ? active.title : t("Jadikan petualangan baru")}</h2>
        {active ? (
          <div className="mt-2.5 flex items-center gap-3">
            <Meter
              label={t("Aktivitas selesai")}
              value={active.completedNodes}
              max={active.totalRequiredNodes}
              tone="#F8B83E"
              track="#4830A9"
              className="max-w-[300px] flex-1"
            />
            <span className="font-black">
              {t("{completedNodes} dari {totalRequiredNodes}", { completedNodes: active.completedNodes, totalRequiredNodes: active.totalRequiredNodes })}
            </span>
          </div>
        ) : null}
      </div>
      <Link
        href={active ? `/learn/adventures/${active.contextId}` : "/learn/new"}
        className="eh-btn eh-btn-gold max-md:w-full"
      >
        {active ? t("Lanjutkan") : t("Bikin petualangan")}
      </Link>
    </section>
  );
}

export function LearnHomeClient({
  level,
  grade,
  subjects,
}: {
  level: string;
  grade: number;
  subjects: SubjectWithCount[];
}) {
  const t = useT();
  const guest = useViewer() === "guest";
  const { data: contexts } = useApi<LearningContextSummaryDTO[]>("/learning-contexts");
  const finished = (contexts ?? []).filter((context) => context.completedAt);
  const done = (subject: SubjectWithCount) => subject.chapterTitles.filter((title) => findChapterContext(finished, grade, title)).length;
  return (
    <div className="relative eh-panel overflow-clip bg-[#C4E7FF]">
      <Cloud className="left-[42%] top-11 w-32" />
      <Cloud className="right-[3%] top-[520px] w-40" delay={5} />
      <Cloud className="left-[1%] top-[880px] w-36" delay={9} />
      <div className="relative mx-auto flex max-w-[980px] flex-col gap-7 px-5 pb-10 pt-5 max-md:gap-5 md:px-6 md:pb-16 md:pt-8">
        <div className="flex items-center justify-between gap-x-4 md:flex-wrap md:gap-x-5 md:gap-y-3.5">
          <h1 className="eh-title text-[clamp(26px,4vw,44px)]">{t("Mau belajar apa hari ini?")}</h1>
          <div className="flex flex-none flex-wrap items-center gap-3">
            <EnergyPill className="max-md:hidden" />
            <RewardPills short className="max-md:hidden" />
            <Link href="/learn/start" className="eh-btn eh-btn-white eh-btn-sm max-md:!gap-1.5 max-md:!px-3">
              {t("Kelas {grade} {level}", { grade, level })}
              <span className="text-[#4830A9] max-md:sr-only">{t("Ganti")}</span>
              <ChevronDown aria-hidden="true" className="h-5 w-5 text-[#4830A9] md:hidden" strokeWidth={3} />
            </Link>
          </div>
        </div>
        <ContinueCard />
        {guest && contexts?.length ? <SaveCard /> : null}
        {/* Di layar lebar keduanya sudah ada di menu samping dan di ujung daftar. */}
        <div className="grid grid-cols-2 gap-3 md:hidden">
          <Link href="/exam/setup" className={SHORTCUT}>
            <span aria-hidden="true" className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-[#FFE8EC] text-[#96203A]">
              <FileText className="h-6 w-6" strokeWidth={2.6} />
            </span>
            {t("Latihan ujian")}
          </Link>
          <Link href="/learn/new" className={SHORTCUT}>
            <span aria-hidden="true" className="grid h-10 w-10 flex-none place-items-center rounded-xl bg-[#E6DEFF] text-[#4830A9]">
              <Plus className="h-6 w-6" strokeWidth={3} />
            </span>
            {t("Topik sendiri")}
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 md:gap-y-7 md:grid-cols-[repeat(auto-fit,minmax(190px,1fr))] md:gap-x-5">
          {subjects.map((subject, index) => (
            <li key={subject.id} className="eh-pin" style={{ animationDelay: `${index * 0.05}s` }}>
              <Link href={`/learn/subjects/${subject.id}`} className="eh-lift flex flex-col items-center rounded-3xl p-1 text-center">
                <span className="eh-isle w-full max-w-[210px]">
                  <Art src={`islands/${subject.id}`} className="eh-float" priority={index < 4} />
                </span>
                <span className="eh-title mt-1 text-[clamp(19px,2.2vw,23px)]">{t(subject.name)}</span>
                <span className="text-base text-[#2D4256]">
                  {!subject.chapterCount
                    ? t("Bab menyusul")
                    : done(subject)
                      ? t("{done} dari {chapterCount} bab", { done: done(subject), chapterCount: subject.chapterCount })
                      : t("{chapterCount} bab", { chapterCount: subject.chapterCount })}
                </span>
                {subject.chapterCount ? (
                  <span aria-hidden="true" className="mt-1.5 block h-2.5 w-[62%] overflow-hidden rounded-full bg-[#8FC4E8]">
                    <span className="block h-full rounded-full bg-[#F8B83E] transition-[width] duration-700" style={{ width: `${(done(subject) / subject.chapterCount) * 100}%` }} />
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
          <li className="eh-pin max-md:hidden" style={{ animationDelay: `${subjects.length * 0.05}s` }}>
            <Link href="/learn/new" className="eh-lift flex h-full flex-col items-center justify-center gap-3 rounded-[26px] border-[3px] border-dashed border-[#4830A9] bg-white/55 p-4 text-center text-[#4830A9]">
              <Plus aria-hidden="true" className="h-12 w-12" strokeWidth={3} />
              <span className="eh-title text-[21px]">{t("Topik atau materi sendiri")}</span>
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}
