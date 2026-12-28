"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronLeft } from "lucide-react";
import type { ChapterInfo, SubjectInfo, SubjectWithCount } from "@/lib/curriculum";
import { cn } from "@/lib/utils";
import { Art, Segmented, StateMessage, SubjectIcon } from "./ui";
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
  const [open, setOpen] = useState<number | null>(0);
  const { data: contexts } = useApi<LearningContextSummaryDTO[]>("/learning-contexts");
  const chapters = books[book] ?? [];
  const half = Math.ceil(chapters.length / 2);
  const shown = chapters
    .map((chapter, index) => ({ chapter, index }))
    .filter(({ index }) => (semester === 1 ? index < half : index >= half));

  return (
    <div>
      <nav aria-label={t("Ganti mapel")} className="sticky top-[var(--appbar,0px)] z-10 flex gap-2.5 overflow-x-auto bg-white px-5 py-3.5 max-md:gap-2 max-md:py-2.5 [scrollbar-width:none] md:top-0 md:px-6">
        {subjects.map((item) => {
          const on = item.id === subject.id;
          return (
            <Link
              key={item.id}
              href={`/learn/subjects/${item.id}`}
              aria-current={on ? "page" : undefined}
              style={on ? { background: item.tint } : undefined}
              className={cn(
                "eh-up eh-wiggle flex min-h-[58px] flex-none items-center gap-2.5 whitespace-nowrap rounded-[18px] border-[2.5px] pl-2.5 pr-[18px] max-md:min-h-12 max-md:gap-1.5 max-md:rounded-full max-md:pl-2 max-md:pr-3.5 text-base font-extrabold",
                on ? "border-[#24243A]" : "border-[#DADBEA] hover:border-[#24243A]"
              )}
            >
              <SubjectIcon id={item.id} size={30} />
              {t(item.name)}
            </Link>
          );
        })}
      </nav>
      <section
        className="mx-5 mt-1 flex items-center justify-between gap-5 rounded-[30px] px-5 py-3 max-md:rounded-3xl md:mx-6 md:px-8 md:py-[22px]"
        style={{ background: subject.tint }}
      >
        <div className="flex min-w-0 flex-col items-start gap-2">
          <Link href="/learn" className="eh-up flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-white pl-2.5 pr-4 text-base font-extrabold max-md:hidden">
            <ChevronLeft aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
            {t("Semua mapel")}
          </Link>
          <h1 className="eh-title text-[clamp(32px,4.6vw,52px)] max-md:sr-only">{t(subject.name)}</h1>
          <p className="text-lg text-[#34355A] max-md:font-black max-md:text-[#24243A]">
            {t("Kelas {grade} {level}{extra}", { grade, level, extra: chapters.length ? t(", {length} bab", { length: chapters.length }) : "" })}
          </p>
        </div>
        <div className="w-[92px] flex-none md:w-[210px]">
          <Art src={`islands/${subject.id}`} className="eh-float" priority />
        </div>
      </section>

      <div className="mx-auto max-w-[820px] px-5 pb-10 pt-4 md:px-6 md:pb-16 md:pt-[26px]">
        {chapters.length === 0 ? (
          <StateMessage
            title={t("Babnya belum ada")}
            action={
              <Link href={`/learn/new?mapel=${subject.id}`} className="eh-btn eh-btn-primary">
                {t("Tulis topik sendiri")}
              </Link>
            }
          >
            {t("Daftar bab {name} kelas {grade} belum masuk ke EduHub. Kamu tetap bisa mulai dari topik atau materimu sendiri.", { name: t(subject.name), grade })}
          </StateMessage>
        ) : (
          <>
            <div className="mb-5 flex flex-wrap gap-3 md:mb-6">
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
              <p className="mb-5 text-base text-[#4A4C66]">
                {t("Judul bab mengikuti buku resmi Indonesia, jadi tetap dalam bahasa Indonesia. Petualangannya disusun dalam bahasa yang kamu pilih.")}
              </p>
            ) : null}
            <ol key={`${book}-${semester}`} className="flex flex-col gap-4">
              {shown.map(({ chapter, index }, position) => {
                const expanded = open === index;
                const context = findChapterContext(contexts ?? [], grade, chapter.title);
                const status = !context ? t("Belum dimulai") : context.completedAt ? t("Sudah selesai") : t("Lagi dipelajari, {completedNodes} dari {totalRequiredNodes}", { completedNodes: context.completedNodes, totalRequiredNodes: context.totalRequiredNodes });
                const params = new URLSearchParams({ mapel: subject.id, topik: topicFor(t, subject.name, grade, chapter) });
                return (
                  <li key={index} className="eh-pin relative flex gap-3 md:gap-[18px]" style={{ animationDelay: `${position * 0.07}s` }}>
                    {position < shown.length - 1 ? (
                      <span aria-hidden="true" className="absolute -bottom-10 left-[19px] top-9 md:left-7 w-[9px] rounded bg-[#E3E4EF]" />
                    ) : null}
                    <span aria-hidden="true" className={cn("eh-disc eh-title relative mt-2 text-[25px] max-md:!h-10 max-md:!w-[46px] max-md:text-xl", context?.completedAt ? "eh-disc-done" : expanded && "eh-disc-now")}>
                      {index + 1}
                    </span>
                    <div className={cn("min-w-0 flex-1 rounded-[22px] border-[2.5px] bg-white transition-colors hover:border-[#6346D9]", expanded ? "border-[#24243A]" : "border-[#DADBEA]")}>
                      <h2>
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() => setOpen(expanded ? null : index)}
                          className="flex min-h-[70px] w-full cursor-pointer items-center justify-between gap-3.5 rounded-[20px] px-5 py-3 text-left max-md:px-4 hover:bg-[#F7F7FC]"
                        >
                          <span className="min-w-0">
                            <span className="eh-title block break-words text-[19px] md:text-[22px]">{chapter.title}</span>
                            <span className={cn("block text-base tracking-normal", context?.completedAt ? "text-[#167A4B]" : context ? "text-[#4830A9]" : "text-[#5A5D75]")}>{status}</span>
                          </span>
                          <ChevronDown aria-hidden="true" className={cn("h-6 w-6 flex-none text-[#5A5D75] transition-[rotate]", expanded && "rotate-180")} strokeWidth={3} />
                        </button>
                      </h2>
                      {expanded ? (
                        <div className="eh-pop flex flex-col items-start gap-4 px-5 pb-6 pt-0.5 max-md:px-4">
                          {chapter.subtopics.length ? (
                            <ul className="flex list-disc flex-col gap-1 pl-5 text-[#4A4C66]">
                              {chapter.subtopics.map((topic) => (
                                <li key={topic}>{topic}</li>
                              ))}
                            </ul>
                          ) : null}
                          <Link href={context ? `/learn/adventures/${context.contextId}` : `/learn/new?${params}`} className="eh-btn eh-btn-primary max-md:w-full">
                            {!context ? t("Mulai bab ini") : context.completedAt ? t("Buka lagi") : t("Lanjutkan")}
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
