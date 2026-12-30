// app/exam/setup/page.tsx
"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Jenjang, Kelas, Semester } from "@/types";
import type { LearnerProfileDTO } from "@/types/eduhub";
import { useApi, failureMessage, uploadMaterial } from "@/components/eduhub/api";
import { SaveLink } from "@/components/eduhub/guest";
import { useViewer } from "@/components/eduhub/Viewer";
import { Board, PAGE, PageHead } from "@/components/kertas/kit";
import { Cut } from "@/components/kertas/parts";
import { FormError, Segmented, StateMessage, SubjectIcon } from "@/components/eduhub/ui";
import { readOngoingExam } from "@/hooks/useExamStore";
import { useGenerateExam } from "@/hooks/useGenerateExam";
import { EXAM_CONFIG, MATA_PELAJARAN, calculateDuration } from "@/lib/constants";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { cn } from "@/lib/utils";
import { useLocale, useT } from "@/components/i18n/LocaleProvider";

const levelOf = (grade: number): Jenjang => (grade <= 6 ? "SD" : grade <= 9 ? "SMP" : "SMA");
const PG_COUNTS = [10, 20, 30, 50];
const ESSAY_COUNTS = [2, 5, 10];
/** Lembar soal di samping formulir. Isinya ikut berubah sesuai pilihan. */
function Paper({ subject, note, total, duration, children }: { subject: string; note: string; total: number; duration: number; children: ReactNode }) {
  const t = useT();
  const line = "block h-3 rounded-full bg-[#DAD2F5]";
  return (
    <div className="relative mx-auto w-full max-w-[420px] pb-4 pr-2 pt-2">
      <div aria-hidden="true" className="absolute inset-0 rotate-[3deg] rounded-[14px] bg-[#FFF6DC] shadow-[0_18px_28px_-12px_rgb(120_60_0/.5)]" />
      <div className="relative -rotate-2 rounded-[14px] bg-[#FFFDF6] px-6 pb-7 pt-6 shadow-[0_14px_24px_-10px_rgb(120_60_0/.55)]">
        <div className="eh-title text-[32px]">{subject}</div>
        <p className="font-black">{note}</p>
        <div aria-hidden="true" className="my-4 border-t-[4px] border-dashed border-[#C9BEFF]" />
        <div aria-hidden="true" className="flex flex-col gap-3.5">
          <span className={line} />
          <span className={cn(line, "w-[70%]")} />
          <div className="grid grid-cols-2 gap-3.5 pt-1">
            {["#FFD23F", "#8FD0FF", "#FF9BC0", "#C9BEFF"].map((tone) => (
              <span key={tone} className="flex items-center gap-2.5">
                <span className="h-[22px] w-[22px] flex-none rounded-full" style={{ background: tone }} />
                <span className={cn(line, "flex-1")} />
              </span>
            ))}
          </div>
        </div>
        <div className="mt-12">
          <p role="status">
            <span className="eh-title block text-[32px]">{t("{count} soal", { count: total })}</span>
            <span className="block font-black">{t("Waktunya {duration} menit", { duration })}</span>
          </p>
          {children}
        </div>
        <Cut name="pensil" width={44} className="!absolute -right-3 bottom-[88px] rotate-12 max-sm:hidden" />
      </div>
    </div>
  );
}

export default function ExamSetupPage() {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const viewer = useViewer();
  const signedIn = viewer === "account";
  const profile = useApi<LearnerProfileDTO>(viewer === "none" ? null : "/me/profile");
  const { isLoading, error, generateExam, reset } = useGenerateExam();

  const [chosenGrade, setChosenGrade] = useState<number | null>(null);
  const [semester, setSemester] = useState<Semester>(1);
  const [subjectId, setSubjectId] = useState("matematika");
  const [pg, setPg] = useState(20);
  const [essay, setEssay] = useState(EXAM_CONFIG.DEFAULT_SOAL_ESSAY);
  const [material, setMaterial] = useState<{ id: string; name: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [ongoing, setOngoing] = useState("");
  // Dibaca setelah tampil karena sessionStorage cuma ada di browser.
  useEffect(() => {
    const timer = setTimeout(() => setOngoing(readOngoingExam()?.metadata.mataPelajaran ?? ""));
    return () => clearTimeout(timer);
  }, []);

  const grade = chosenGrade ?? profile.data?.grade ?? 7;
  const jenjang = levelOf(grade);
  const subjects = MATA_PELAJARAN.filter((item) => item.tersediaUntuk.includes(jenjang));
  const subject = subjects.find((item) => item.id === subjectId) ?? subjects[0];
  const duration = calculateDuration(pg, essay);

  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.size > EXAM_CONFIG.MAX_FILE_SIZE) return setUploadError(t("Filenya kebesaran. Maksimal 10 MB."));
    setUploading(true);
    setUploadError("");
    try {
      const result = await uploadMaterial(file);
      setMaterial({ id: result.materialId, name: result.fileName });
    } catch (failure) {
      setUploadError(failureMessage(failure));
    } finally {
      setUploading(false);
    }
  }

  async function start() {
    for (const key of ["examData", "examAnswers", "examResult", "examStartTime", "examSetup"]) sessionStorage.removeItem(key);
    const setup = {
      jenjang,
      kelas: grade as Kelas,
      semester,
      mataPelajaran: subject.id,
      jumlahSoalPG: pg,
      jumlahSoalEssay: essay,
    };
    const exam = await generateExam({ ...setup, materialId: material?.id });
    if (!exam) return;
    sessionStorage.setItem("examData", JSON.stringify(exam));
    sessionStorage.setItem("examSetup", JSON.stringify({ ...setup, durasi: duration }));
    router.push("/exam/start");
  }

  if (isLoading || error) {
    return (
      <div className="eh grid eh-panel place-items-center p-[18px]">
        <Board className="w-full max-w-[560px]">
        {error ? (
          <StateMessage
            role="alert"
            mood="encourage"
            title={t("Soalnya belum jadi")}
            action={
              <button type="button" onClick={reset} className="eh-btn eh-btn-primary">
                {t("Coba lagi")}
              </button>
            }
          >
            {t(error)}
          </StateMessage>
        ) : (
          <StateMessage role="status" mood="write" title={t("Lagi bikin soal")}>
            {t("Biasanya 30 sampai 40 detik. Jangan tutup halaman ini, ya.")}
          </StateMessage>
        )}
        </Board>
      </div>
    );
  }

  const startButton = (
    <button type="button" disabled={uploading} onClick={() => void start()} className="eh-btn eh-btn-primary eh-btn-lg mt-4 w-full">
      {t("Mulai kerjakan")}
    </button>
  );

  return (
    <div className={cn("eh", PAGE)}>
      <PageHead title={t("Latihan ujian")} note={t("Latihan soal ulangan, sesuai kelas dan semestermu.")}>
        {signedIn ? (
          <Link href="/settings?tab=ujian" className="eh-btn eh-btn-white max-md:!hidden">
            {t("Riwayat")}
          </Link>
        ) : viewer === "none" ? (
          <div className="flex items-center gap-4">
            <LanguageSwitch />
            <Link href="/login?next=/exam/setup" className="eh-btn eh-btn-white">
              {t("Masuk")}
            </Link>
          </div>
        ) : null}
      </PageHead>
      {locale === "en" ? <p className="font-black">{t("Soal dan pembahasannya ditulis dalam bahasa Indonesia.")}</p> : null}
      {ongoing ? (
        <Board tone="#FFF0C2" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <p className="min-w-0 flex-[1_1_260px] text-lg">
            <span className="block font-black">{t("Ujian {subject} belum selesai", { subject: t(ongoing) })}</span>
            {t("Waktunya masih jalan. Jawabanmu yang tadi masih ada.")}
          </p>
          <Link href="/exam/start" className="eh-btn eh-btn-ink max-sm:w-full">
            {t("Lanjutkan")}
          </Link>
        </Board>
      ) : null}
      <div className="grid items-start gap-[30px] lg:grid-cols-[minmax(0,1.72fr)_minmax(0,1fr)]">
        <Board className="flex min-w-0 flex-col gap-6 md:!p-[34px]">
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
            <label className="block w-full flex-[1_1_220px]">
              <span className="mb-2 block font-black">{t("Kelas")}</span>
              <select value={grade} onChange={(event) => setChosenGrade(Number(event.target.value))} className="eh-field">
                {Array.from({ length: 12 }, (_, index) => index + 1).map((value) => (
                  <option key={value} value={value}>
                    {t("Kelas {value} {levelOf}", { value, levelOf: levelOf(value) })}
                  </option>
                ))}
              </select>
            </label>
            <Segmented
              label={t("Semester")}
              value={semester}
              onChange={setSemester}
              options={[
                { value: 1, label: t("Semester 1") },
                { value: 2, label: t("Semester 2") },
              ]}
            />
          </div>
          <section aria-labelledby="mapel">
            <h2 id="mapel" className="eh-title mb-3 text-[27px]">
              {t("Mapelnya apa?")}
            </h2>
            <div role="group" aria-labelledby="mapel" className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:gap-3.5">
              {subjects.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.id === subject.id}
                  onClick={() => setSubjectId(item.id)}
                  className="eh-up flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[20px] bg-[#FFF3D6] px-1.5 py-3 text-center text-[15px] font-black leading-tight max-[389px]:text-[13.5px] aria-pressed:bg-[#5B2BE0] aria-pressed:text-white md:text-base md:leading-tight"
                >
                  <SubjectIcon id={item.id} size={50} />
                  {t(item.nama)}
                </button>
              ))}
            </div>
          </section>
          <div className="flex flex-wrap gap-x-9 gap-y-6">
            <section>
              <h2 className="eh-title mb-3 text-2xl">{t("Pilihan ganda")}</h2>
              <Segmented label={t("Jumlah pilihan ganda")} value={pg} onChange={setPg} options={PG_COUNTS.map((value) => ({ value, label: String(value) }))} />
            </section>
            <section>
              <h2 className="eh-title mb-3 text-2xl">{t("Esai")}</h2>
              <Segmented label={t("Jumlah esai")} value={essay} onChange={setEssay} options={ESSAY_COUNTS.map((value) => ({ value, label: String(value) }))} />
            </section>
          </div>
        </Board>
        <div className="lg:sticky lg:top-6 lg:row-span-2">
          <Paper subject={t(subject.nama)} note={t("Kelas {grade} {educationLevel}, semester {semester}", { grade, educationLevel: jenjang, semester })} total={pg + essay} duration={duration}>
            {startButton}
          </Paper>
        </div>
        <Board className="flex flex-col items-center gap-x-6 gap-y-3.5 text-center sm:flex-row sm:text-left">
          <Cut name="kasRp" width={96} />
          <div className="min-w-0 flex-1">
            <h2 className="eh-title text-[27px]">{t("Pakai materi sendiri")}</h2>
            <p>{signedIn ? t("Boleh dilewati. PDF, Word, atau PowerPoint, maksimal 10 MB. Memakai 1 energi.") : t("Masuk dulu kalau mau pakai materimu. Tanpa materi, soal dibuat dari kurikulum.")}</p>
            {material ? <p className="mt-1 break-words font-black text-[#167A4B]">{material.name}</p> : null}
            <FormError>{uploadError}</FormError>
          </div>
          {material ? (
            <button type="button" aria-label={t("Lepas {name}", { name: material.name })} onClick={() => setMaterial(null)} className="eh-btn eh-btn-white max-sm:w-full">
              {t("Lepas")}
            </button>
          ) : signedIn ? (
            <label className="eh-btn eh-btn-ink focus-within:outline focus-within:outline-4 focus-within:outline-offset-4 focus-within:outline-[#24143F] max-sm:w-full">
              {uploading ? t("Lagi dibaca") : t("Pilih file")}
              <input
                type="file"
                accept=".pdf,.docx,.pptx"
                disabled={uploading}
                className="sr-only"
                onChange={(event) => {
                  void upload(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          ) : (
            <SaveLink next="/exam/setup" className="eh-btn eh-btn-ink max-sm:w-full">
              {t("Masuk")}
            </SaveLink>
          )}
        </Board>
      </div>
    </div>
  );
}
