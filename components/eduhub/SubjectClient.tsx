"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { ChapterInfo, SubjectInfo, SubjectWithCount } from "@/lib/curriculum";
import { BackPill, Board, ISLES, Isle, PAGE } from "@/components/kertas/kit";
import { Segmented, StateMessage, SubjectIcon } from "./ui";
import { findChapterContext } from "@/lib/chapter-progress";
import type { LearningContextSummaryDTO } from "@/types/eduhub";
import { useApi } from "./api";
import { useLocale, useT } from "@/components/i18n/LocaleProvider";
import type { Translate } from "@/lib/i18n/translate";

/** Topik yang dikirim ke pembuat petualangan. Batas server 200 karakter. */
function topicFor(t: Translate, subject: string, grade: number, chapter: ChapterInfo): string {
  const base = t("{subject} kelas {grade}: {title}", { subject: t(subject), grade, title: chapter.title });
  const detail = chapter.subtopics.reduce((text, topic) => {
    const next = text ? `${text}, ${topic}` : topic;
    return base.length + next.length + 3 <= 200 ? next : text;
  }, "");
  return (detail ? `${base} (${detail})` : base).slice(0, 200);
}

export function SubjectClient({
  level,
  grade,
  subject,
  subjects,
  books,
}: {
  level: string;
  grade: number;
  subject: SubjectInfo;
  subjects: SubjectWithCount[];
  books: ChapterInfo[][];
}) {
  const t = useT();
  const locale = useLocale();
  const [book, setBook] = useState(0);
  const [semester, setSemester] = useState(1);
  const [open, setOpen] = useState(0);
  const detail = useRef<HTMLDivElement>(null);
  const { data: contexts } = useApi<LearningContextSummaryDTO[]>("/learning-contexts");
  const chapters = books[book] ?? [];
  const half = Math.ceil(chapters.length / 2);
  const shown = chapters
    .map((chapter, index) => ({ chapter, index }))
    .filter(({ index }) => (semester === 1 ? index < half : index >= half));

  const picked = chapters[open];
  const contextOf = (chapter: ChapterInfo) => findChapterContext(contexts ?? [], grade, chapter.title);
  const pickedContext = picked && contextOf(picked);
  const params = picked && new URLSearchParams({ mapel: subject.id, topik: topicFor(t, subject.name, grade, picked) });

  function pick(index: number) {
    setOpen(index);
    if (!matchMedia("(min-width: 64rem)").matches) detail.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div className={PAGE}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackPill href="/learn">{t("Semua pulau")}</BackPill>
        <Link href="/learn/start" className="k-stat !px-[18px] !text-base md:!text-lg">
          {t("Kelas {grade} {level}", { grade, level })}
          <span className="text-[#5B2BE0]">{t("Ganti")}</span>
        </Link>
      </div>
      <nav aria-label={t("Ganti mapel")} className="-mx-[18px] flex gap-2 overflow-x-auto px-[18px] pb-2 pt-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:p-0">
        {subjects.map((item) => (
          <Link key={item.id} href={`/learn/subjects/${item.id}`} aria-current={item.id === subject.id ? "page" : undefined} className="k-subject">
            <SubjectIcon id={item.id} size={40} />
            {t(item.name)}
          </Link>
        ))}
      </nav>
      <section data-watch="1" suppressHydrationWarning data-board="1" className="k-card flex items-center justify-between gap-5 border-[7px] border-white !bg-[#6C35F0] px-[18px] py-4 !text-white md:border-8 md:px-8 md:py-[22px]">
        <div className="min-w-0">
          <h1 className="eh-title break-words text-[clamp(28px,4.4vw,58px)] !leading-none">{t(subject.name)}</h1>
          <p className="mt-1.5 text-lg font-black">
            {t("Kelas {grade} {level}{extra}", { grade, level, extra: chapters.length ? t(", {length} bab", { length: chapters.length }) : "" })}
          </p>
        </div>
        <span className="md:hidden">
          <SubjectIcon id={subject.id} size={76} />
        </span>
        <span className="max-md:hidden">
          <SubjectIcon id={subject.id} size={110} />
        </span>
      </section>

      {!picked ? (
        <Board>
          <StateMessage
            mood="write"
            title={t("Babnya belum ada")}
            action={
              <Link href={`/learn/new?mapel=${subject.id}`} className="eh-btn eh-btn-primary">
                {t("Tulis topik sendiri")}
              </Link>
            }
          >
            {t("Daftar bab {name} kelas {grade} belum masuk ke EduHub. Kamu tetap bisa mulai dari topik atau materimu sendiri.", { name: t(subject.name), grade })}
          </StateMessage>
        </Board>
      ) : (
        <div className="grid items-start gap-[30px] lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-[22px]">
            <div className="flex flex-wrap gap-3">
              {books.length > 1 ? (
                <Segmented
                  label={t("Buku")}
                  value={book}
                  onChange={(value) => {
                    setBook(value);
                    setSemester(1);
                    setOpen(0);
                  }}
                  options={[
                    { value: 0, label: t("Umum") },
                    { value: 1, label: t("Tingkat lanjut") },
                  ]}
                />
              ) : null}
              <Segmented
                label={t("Semester")}
                value={semester}
                onChange={(value) => {
                  setSemester(value);
                  setOpen(value === 1 ? 0 : half);
                }}
                options={[
                  { value: 1, label: t("Semester 1") },
                  { value: 2, label: t("Semester 2") },
                ]}
              />
            </div>
            {locale === "en" ? (
              <p className="text-base font-extrabold">{t("Judul bab mengikuti buku resmi Indonesia, jadi tetap dalam bahasa Indonesia. Petualangannya disusun dalam bahasa yang kamu pilih.")}</p>
            ) : null}
            <ol key={`${book}-${semester}`} data-watch="1" suppressHydrationWarning className="flex flex-wrap justify-center gap-x-[18px] gap-y-5 md:gap-x-4 md:gap-y-7 lg:justify-start">
              {shown.map(({ chapter, index }) => {
                const context = contextOf(chapter);
                const [tone, color, status] = !context
                  ? ["#E9E2FA", "#5B4A80", t("Belum dimulai")]
                  : context.completedAt
                    ? ["#4FDB95", "#167A4B", t("Selesai")]
                    : ["#FFD23F", "#5B2BE0", t("{completedNodes} dari {totalRequiredNodes}", { completedNodes: context.completedNodes, totalRequiredNodes: context.totalRequiredNodes })];
                return (
                  <li key={index} className="w-[calc(50%-9px)] max-w-[158px] xl:w-[222px] xl:max-w-none">
                    <button type="button" aria-pressed={open === index} onClick={() => pick(index)} className="k-pick block w-full">
                      <span className="relative block">
                        <Isle isle={ISLES[index % ISLES.length]} ratio="1 / .78" />
                        <span className="k-node k-number" style={{ "--w": tone }}>
                          {index + 1}
                        </span>
                      </span>
                      <span className="k-card relative mx-1 -mt-[20%] block !rounded-[20px] px-3 pb-3 pt-2.5">
                        <span className="eh-title block break-words text-lg !leading-[1.1] xl:text-[22px]">{chapter.title}</span>
                        <span className="block text-[15px] font-black" style={{ color }}>
                          {status}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
          <div ref={detail} className="lg:sticky lg:top-[30px]">
            <Board aria-live="polite" className="border-8 border-[#FFD23F]">
              <span className="font-black text-[#5B2BE0]">{t("Bab {number}", { number: open + 1 })}</span>
              <h2 className="eh-title mb-2.5 mt-0.5 break-words text-[28px] md:text-[32px]">{picked.title}</h2>
              {picked.subtopics.length ? (
                <>
                  <p className="font-black">{t("Yang dipelajari")}</p>
                  <ul className="mt-1 flex flex-col gap-1.5">
                    {picked.subtopics.map((topic) => (
                      <li key={topic} className="leading-snug">
                        {topic}
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
              <Link href={pickedContext ? `/learn/adventures/${pickedContext.contextId}` : `/learn/new?${params}`} className="eh-btn eh-btn-primary mt-[18px] w-full">
                {!pickedContext ? t("Mulai bab ini") : pickedContext.completedAt ? t("Buka lagi") : t("Lanjutkan")}
              </Link>
            </Board>
          </div>
        </div>
      )}
    </div>
  );
}
