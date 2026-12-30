"use client";

import Link from "next/link";
import type { SubjectWithCount } from "@/lib/curriculum";
import type { LearningContextSummaryDTO } from "@/types/eduhub";
import { useApi } from "./api";
import { EnergyPill } from "./Energy";
import { SaveCard } from "./guest";
import { RewardPills } from "./RewardPill";
import { useViewer } from "./Viewer";
import { Meter, Sk, Waiting } from "./ui";
import { findChapterContext } from "@/lib/chapter-progress";
import { useT } from "@/components/i18n/LocaleProvider";
import { Diorama, Prop } from "@/components/kertas/parts";
import { SUBJECT_ART, type SpriteName } from "@/components/kertas/sprites";

const ISLES: SpriteName[] = ["pulauU", "pulauH", "pulauK", "pulauP", "pulauT"];
/** Benda yang tinggi dan ramping digambar lebih kecil supaya tidak keluar dari pulaunya. */
const SLIM: readonly SpriteName[] = ["pohon1", "merahputih", "rumah", "kasRp", "candi2", "labu"];

/** Pulau besar tempat petualangan terakhir. Ukurannya mengikuti lebar layar. */
function HeroIsle() {
  return (
    <div className="mx-auto w-[300px] flex-none max-lg:-mb-5 max-lg:-mt-2.5 lg:-my-[46px] lg:w-[min(430px,34vw)] [&_.k-cut]:max-w-none">
      <Diorama width="100%" ratio="1 / .84">
        <Prop name="pulauH" size={100} x={50} bottom={0} z={-40} />
        <Prop name="pohon1" size={24} x={24} bottom={42} z={-10} delay={100} />
        <Prop name="cemara1" size={19} x={78} bottom={44} z={-10} delay={200} />
        <Prop name="r_jalan" size={36} x={52} bottom={38} z={40} delay={320} />
        <Prop name="jamur" size={13} x={86} bottom={40} z={50} delay={420} />
        <Prop name="bunga" size={9} x={12} bottom={42} z={50} delay={480} />
      </Diorama>
    </div>
  );
}

function ContinueCard() {
  const t = useT();
  const { data, error, loading, reload } = useApi<LearningContextSummaryDTO[]>("/learning-contexts");
  if (loading) {
    return (
      <Waiting label={t("Memuat petualangan terakhir")} className="eh-on-color">
        <Sk className="h-[430px] !rounded-[30px] lg:h-[280px]" />
      </Waiting>
    );
  }
  if (error) {
    return (
      <div role="alert" className="k-card flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <span>{t("Petualangan terakhirmu belum berhasil dibuka. {error}", { error })}</span>
        <button type="button" onClick={reload} className="eh-btn eh-btn-primary eh-btn-sm">
          {t("Coba lagi")}
        </button>
      </div>
    );
  }
  const active = data?.find((item) => !item.completedAt);
  return (
    <section
      data-watch="1" suppressHydrationWarning
      aria-label={active ? t("Lanjutkan") : t("Mulai petualangan")}
      className="k-card flex flex-col gap-5 border-[7px] border-white !bg-[#6C35F0] px-5 py-[22px] !text-white lg:mt-6 lg:flex-row lg:items-center lg:justify-between lg:border-[9px] lg:px-10 lg:py-8"
    >
      <div className="flex max-w-[520px] flex-1 flex-col items-start gap-3.5">
        <span className="text-lg font-black">
          {active ? (active.classroomName ? t("Dari {classroomName}", { classroomName: active.classroomName }) : t("Terakhir kamu sampai di sini")) : t("Punya catatan atau topik sendiri?")}
        </span>
        <h2 className="eh-title text-[32px] !leading-none lg:text-[clamp(34px,3.3vw,46px)]">{active ? active.title : t("Jadikan petualangan baru")}</h2>
        {active ? (
          <div className="flex items-center gap-3.5 self-stretch">
            <Meter label={t("Aktivitas selesai")} value={active.completedNodes} max={active.totalRequiredNodes} tone="#FFD23F" track="#4A1FB8" className="!h-[18px] flex-1" />
            <strong className="font-black">{t("{completedNodes} dari {totalRequiredNodes}", { completedNodes: active.completedNodes, totalRequiredNodes: active.totalRequiredNodes })}</strong>
          </div>
        ) : (
          <p className="text-[19px] font-extrabold">{t("Kirim materimu, nanti jadi pulau buat dijelajahi.")}</p>
        )}
        <Link href={active ? `/learn/adventures/${active.contextId}` : "/learn/new"} className="eh-btn eh-btn-gold eh-btn-lg mt-1.5">
          {active ? t("Lanjutkan") : t("Bikin petualangan")}
        </Link>
      </div>
      <HeroIsle />
    </section>
  );
}

function Island({ href, art, isle, title, note, progress, order }: { href: string; art: SpriteName; isle: SpriteName; title: string; note: string; /** 0 sampai 1. */ progress?: number; order: number }) {
  return (
    <li className="w-[calc(50%-9px)] max-w-[158px] xl:w-[204px] xl:max-w-none">
      <Link href={href} className="k-isle">
        <Diorama width="100%" ratio="1 / .98" className={order % 2 ? "k-float" : undefined}>
          <Prop name={isle} size={100} x={50} bottom={0} z={-20} />
          <Prop name={art} size={SLIM.includes(art) ? 36 : 42} x={50} bottom={42} z={30} delay={order * 70} />
        </Diorama>
        <span className="k-card relative -mt-[46px] min-w-[130px] !rounded-[20px] px-4 pb-[11px] pt-2.5 text-center xl:-mt-[58px] xl:min-w-[150px]">
          <strong className="eh-title block text-lg !leading-[1.1] xl:text-[21px]">{title}</strong>
          <span className="block text-[15px]">{note}</span>
          {progress ? (
            <span aria-hidden="true" className="mt-[7px] block h-[9px] overflow-hidden rounded-full bg-[#E6E0F5]">
              <span className="k-fill block h-full rounded-full bg-[#FFB020]" style={{ width: `${`${progress * 100}%`}` }} />
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  );
}

export function LearnHomeClient({ name, level, grade, subjects }: { /** Kosong untuk yang belum punya akun. */ name: string; level: string; grade: number; subjects: SubjectWithCount[] }) {
  const t = useT();
  const guest = useViewer() === "guest";
  const { data: contexts } = useApi<LearningContextSummaryDTO[]>("/learning-contexts");
  const finished = (contexts ?? []).filter((context) => context.completedAt);
  return (
    <div className="mx-auto flex max-w-[1300px] flex-col gap-6 px-[18px] pb-10 pt-[18px] md:gap-[30px] md:px-[clamp(24px,3.75vw,54px)] md:pb-[90px] md:pt-[34px]">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5">
        <h1 className="eh-title text-[36px] !leading-none md:text-[clamp(34px,3.5vw,50px)]">{name ? t("Halo, {name}! Mau ke mana?", { name }) : t("Mau ke mana hari ini?")}</h1>
        <div className="flex flex-wrap items-center gap-2.5">
          <EnergyPill className="max-md:hidden" />
          <RewardPills short className="max-md:hidden" />
          <Link href="/learn/start" className="k-stat !px-[18px] !text-base md:!text-lg">
            {t("Kelas {grade} {level}", { grade, level })}
            <span className="text-[#5B2BE0]">{t("Ganti")}</span>
          </Link>
        </div>
      </div>
      <ContinueCard />
      {guest && contexts?.length ? <SaveCard className="!bg-[#FFD23F]" /> : null}
      <section data-watch="1" suppressHydrationWarning aria-labelledby="pulau" className="mt-3.5">
        <h2 id="pulau" className="eh-title text-center text-[30px] !leading-none md:text-[40px]">
          {t("Pilih pulaumu")}
        </h2>
        <ul className="mt-[18px] flex flex-wrap justify-center gap-x-[18px] gap-y-[22px] md:gap-x-3.5 md:gap-y-[34px]">
          {subjects.map((subject, index) => {
            const done = subject.chapterTitles.filter((title) => findChapterContext(finished, grade, title)).length;
            return (
              <Island
                key={subject.id}
                order={index}
                href={`/learn/subjects/${subject.id}`}
                art={SUBJECT_ART[subject.id]}
                isle={ISLES[index % ISLES.length]}
                title={t(subject.name)}
                note={
                  !subject.chapterCount
                    ? t("Bab menyusul")
                    : done
                      ? t("{done} dari {chapterCount} bab", { done, chapterCount: subject.chapterCount })
                      : t("{chapterCount} bab", { chapterCount: subject.chapterCount })
                }
                progress={subject.chapterCount ? done / subject.chapterCount : 0}
              />
            );
          })}
          <Island order={subjects.length} href="/learn/new" art="kasRp" isle="pulauT" title={t("Topik sendiri")} note={t("Dari materi atau idemu")} />
          <li className="w-[158px] md:hidden">
            <Link href="/exam/setup" className="k-isle">
              <Diorama width="100%" ratio="1 / .98">
                <Prop name="pulauK" size={100} x={50} bottom={0} z={-20} />
                <Prop name="kartu" size={52} x={50} bottom={42} z={30} delay={300} />
              </Diorama>
              <span className="k-card relative -mt-[46px] min-w-[130px] !rounded-[20px] px-4 pb-[11px] pt-2.5 text-center">
                <strong className="eh-title block text-lg !leading-[1.1]">{t("Latihan ujian")}</strong>
                <span className="block text-[15px]">{t("Pakai timer")}</span>
              </span>
            </Link>
          </li>
        </ul>
      </section>
    </div>
  );
}
