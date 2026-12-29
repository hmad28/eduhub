// app/exam/setup/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import type { Jenjang, Kelas, Semester } from "@/types";
import type { LearnerProfileDTO } from "@/types/eduhub";
import { useApi, failureMessage, uploadMaterial } from "@/components/eduhub/api";
import { SaveLink } from "@/components/eduhub/guest";
import { useViewer } from "@/components/eduhub/Viewer";
import { Logo } from "@/components/eduhub/Logo";
import { StickyAction } from "@/components/eduhub/MobileBars";
import { FormError, Segmented, StateMessage, SubjectIcon } from "@/components/eduhub/ui";
import { readOngoingExam } from "@/hooks/useExamStore";
import { useGenerateExam } from "@/hooks/useGenerateExam";
import { EXAM_CONFIG, MATA_PELAJARAN, calculateDuration } from "@/lib/constants";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { SUBJECTS } from "@/lib/subjects";
import { cn } from "@/lib/utils";
import { useLocale, useT } from "@/components/i18n/LocaleProvider";

const levelOf = (grade: number): Jenjang => (grade <= 6 ? "SD" : grade <= 9 ? "SMP" : "SMA");
const PG_COUNTS = [10, 20, 30, 50];
const ESSAY_COUNTS = [2, 5, 10];
const TINTS: Record<string, string> = Object.fromEntries(SUBJECTS.map((item) => [item.id, item.tint]));
const OPTION_WIDTHS = ["52%", "66%", "44%", "58%"];

function Paper({ subject, grade, pg, essay, tint }: { tint: string; subject: string; grade: number; pg: number; essay: number }) {
  const t = useT();
  return (
    <div aria-hidden="true" className="relative mx-3.5 mb-9 mt-2.5">
      <div className="absolute inset-0 -rotate-[4deg] rounded-[14px] border-[3px] border-[#24243A] " style={{ background: tint }} />
      <div className="relative rotate-[1.5deg] rounded-[14px] border-[3px] border-[#24243A] bg-white px-6 pb-7 pt-6">
        <div className="flex items-start justify-between gap-3 border-b-[3px] border-[#24243A] pb-3.5">
          <div>
            <div className="eh-title text-[27px]">{subject}</div>
            <div className="text-[#4A4C66]">{t("Kelas {grade}", { grade })}</div>
          </div>
          <div className="eh-title grid h-[66px] w-[66px] flex-none rotate-[10deg] place-items-center rounded-full border-[3px] border-[#B52E47] text-[25px] text-[#96203A]">
            {pg + essay}
          </div>
        </div>
        <div className="flex flex-col gap-3.5 pt-[18px] font-black">
          <div>
            1. <span className="inline-block h-2.5 w-[74%] rounded bg-[#A9ABC4]" />
          </div>
          {OPTION_WIDTHS.map((width, index) => (
            <div key={width} className="flex items-center gap-3">
              <span className="grid h-7 w-7 place-items-center rounded-full border-[2.5px] border-[#24243A] text-sm">{"ABCD"[index]}</span>
              <span className="h-2.5 rounded bg-[#DADBEA]" style={{ width }} />
            </div>
          ))}
          <div>
            {pg + 1}. <span className="inline-block h-2.5 w-[62%] rounded bg-[#A9ABC4]" />
          </div>
          <div className="h-11 rounded-xl border-[2.5px] border-dashed border-[#8587A1]" />
        </div>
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
      <div className="eh grid eh-panel place-items-center bg-white">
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
          <StateMessage role="status" title={t("Lagi bikin soal")}>
            {t("Biasanya 30 sampai 40 detik. Jangan tutup halaman ini, ya.")}
          </StateMessage>
        )}
      </div>
    );
  }

  return (
    <div className="eh eh-panel bg-white">
      {viewer !== "none" ? null : (
        <header className="mx-auto flex max-w-[1080px] items-center justify-between gap-4 px-5 py-4 md:px-7">
          <Link href="/" aria-label={t("EduHub, beranda")} className="flex min-h-11 items-center rounded-xl">
            <Logo size={34} />
          </Link>
          <div className="flex items-center gap-4">
            <LanguageSwitch />
            <Link href="/login?next=/exam/setup" className="eh-link flex min-h-11 items-center">
              {t("Masuk")}
            </Link>
          </div>
        </header>
      )}
      <div className="mx-auto max-w-[1080px] px-5 pt-4 md:px-7 md:pb-16 md:pt-6">
        <div className={cn("flex flex-wrap items-center justify-between gap-x-5", viewer !== "none" && "max-md:sr-only")}>
          <h1 className="eh-title text-[clamp(34px,4.4vw,48px)]">{t("Latihan ujian")}</h1>
          {signedIn ? (
            <Link href="/settings?tab=ujian" className="eh-link flex min-h-11 items-center">
              {t("Riwayat ujian")}
            </Link>
          ) : null}
        </div>
        <p className="text-[#4A4C66]">{t("Latihan soal ulangan, sesuai kelas dan semestermu.")}</p>
        {locale === "en" ? <p className="mt-1 font-extrabold text-[#4830A9]">{t("Soal dan pembahasannya ditulis dalam bahasa Indonesia.")}</p> : null}
        {ongoing ? (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-3xl bg-[#FFF1D8] px-6 py-4">
            <p className="min-w-0 flex-[1_1_260px]">
              <span className="block font-black">{t("Ujian {subject} belum selesai", { subject: t(ongoing) })}</span>
              {t("Waktunya masih jalan. Jawabanmu yang tadi masih ada.")}
            </p>
            <Link href="/exam/start" className="eh-btn eh-btn-gold max-sm:w-full">
              {t("Lanjutkan")}
            </Link>
          </div>
        ) : null}
        <div className="mt-7 flex flex-wrap items-start max-md:mt-5 gap-x-14 gap-y-10">
          <div className="flex min-w-0 flex-[999_1_460px] flex-col gap-8 max-md:gap-6 max-md:pb-6">
            <div className="flex flex-wrap items-end gap-x-6 gap-y-5">
              <label className="block w-full md:w-[200px]">
                <span className="eh-title mb-3 block text-2xl">{t("Kelas")}</span>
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
              <h2 id="mapel" className="eh-title mb-3 text-2xl">
                {t("Mapel")}
              </h2>
              <div role="group" aria-labelledby="mapel" className="grid grid-cols-3 gap-3 max-sm:text-[15px] max-sm:leading-tight">
                {subjects.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={item.id === subject.id}
                    onClick={() => setSubjectId(item.id)}
                    style={item.id === subject.id ? { background: TINTS[item.id], borderColor: "#24243A" } : undefined}
                    className="eh-choice flex min-h-[104px] flex-col max-md:min-h-[92px] items-center justify-center gap-2 px-2 py-3 !text-center font-extrabold"
                  >
                    <SubjectIcon id={item.id} size={40} />
                    {t(item.nama)}
                  </button>
                ))}
              </div>
            </section>
            <section>
              <h2 className="eh-title mb-3 text-2xl">{t("Pilihan ganda")}</h2>
              <Segmented label={t("Jumlah pilihan ganda")} value={pg} onChange={setPg} options={PG_COUNTS.map((value) => ({ value, label: String(value) }))} />
            </section>
            <section>
              <h2 className="eh-title mb-3 text-2xl">{t("Esai")}</h2>
              <Segmented label={t("Jumlah esai")} value={essay} onChange={setEssay} options={ESSAY_COUNTS.map((value) => ({ value, label: String(value) }))} />
            </section>
            <section className="rounded-3xl bg-[#F7F7FC] px-6 py-5">
              <h2 className="eh-title text-2xl">{t("Pakai materi sendiri")}</h2>
              <p className="text-[#4A4C66]">
                {signedIn ? t("Boleh dilewati. PDF, Word, atau PowerPoint, maksimal 10 MB. Memakai 1 energi.") : t("Masuk dulu kalau mau pakai materimu. Tanpa materi, soal dibuat dari kurikulum.")}
              </p>
              {material ? (
                <p className="mt-3 flex items-center gap-3 font-extrabold text-[#167A4B]">
                  <span className="min-w-0 break-words">{material.name}</span>
                  <button type="button" aria-label={t("Lepas {name}", { name: material.name })} onClick={() => setMaterial(null)} className="grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-xl text-[#4A4C66]">
                    <X aria-hidden="true" className="h-6 w-6" strokeWidth={3} />
                  </button>
                </p>
              ) : signedIn ? (
                <label className="eh-btn eh-btn-white eh-btn-sm mt-3 focus-within:outline focus-within:outline-4 focus-within:outline-offset-4 focus-within:outline-[#F8B83E]">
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
                <SaveLink next="/exam/setup" className="eh-btn eh-btn-white eh-btn-sm mt-3">
                  {t("Masuk")}
                </SaveLink>
              )}
              <FormError>{uploadError}</FormError>
            </section>
          </div>
          <div className="mx-auto w-full max-w-[420px] flex-[1_1_300px] max-md:hidden lg:sticky lg:top-6">
            <Paper tint={TINTS[subject.id]} subject={t(subject.nama)} grade={grade} pg={pg} essay={essay} />
            <p role="status" className="mb-3.5 text-center font-extrabold">
              {t("{pg} soal, waktunya {duration} menit", { pg: pg + essay, duration })}
            </p>
            <button type="button" disabled={uploading} onClick={() => void start()} className="eh-btn eh-btn-primary eh-btn-lg w-full">
              {t("Mulai kerjakan")}
            </button>
          </div>
        </div>
        <StickyAction className="flex items-center gap-4">
          <p className="flex-none leading-tight">
            <span className="block text-lg font-black">{t("{count} soal", { count: pg + essay })}</span>
            <span className="block text-[15px] text-[#4A4C66]">{t("{duration} menit", { duration })}</span>
          </p>
          <button type="button" disabled={uploading} onClick={() => void start()} className="eh-btn eh-btn-primary flex-1">
            {t("Mulai kerjakan")}
          </button>
        </StickyAction>
      </div>
    </div>
  );
}
