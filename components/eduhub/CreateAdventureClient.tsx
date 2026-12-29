"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Upload, X, Zap } from "lucide-react";
import { EXAM_CONFIG } from "@/lib/constants";
import type {
  AdventureThemeId,
  DifficultyLevel,
  EducationLevel,
  GenerateAdventureAcceptedDTO,
  MaterialListItem,
} from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { activeJobHref, api, ApiFailure, failureMessage, newRequestId, rememberActiveJob, uploadMaterial, useApi } from "./api";
import { OutOfEnergy, useEnergy } from "./Energy";
import { SaveLink } from "./guest";
import { useViewer } from "./Viewer";
import { Art, Fox, FormError, Meter, Segmented, type FoxMood } from "./ui";
import { useLocale, useT } from "@/components/i18n/LocaleProvider";
import { msg } from "@/lib/i18n/translate";

interface Props {
  initialTopic: string;
  initialMaterialId: string | null;
  subjectName: string | null;
  theme: AdventureThemeId;
  backHref: string;
  grade: number | null;
  forTeacher: boolean;
}

const GOALS: { value: DifficultyLevel; title: string; note: string }[] = [
  { value: "beginner", title: msg("Paham dari awal"), note: msg("Pelan-pelan, banyak contoh") },
  { value: "intermediate", title: msg("Siap ulangan"), note: msg("Soalnya lebih menantang") },
];
const PREVIEW: AdventureThemeId[] = ["emerald", "amber", "indigo", "sky", "rose"];
const levelOf = (grade: number): EducationLevel => (grade <= 6 ? "SD" : grade <= 9 ? "SMP" : "SMA");

function Bubble({ mood, title, children }: { mood: FoxMood; title: string; children: string }) {
  return (
    <div className="flex items-center gap-[18px]">
      <div className="w-[clamp(76px,9vw,104px)] flex-none">
        <Fox mood={mood} />
      </div>
      <div className="rounded-3xl border-[2.5px] border-[#24243A] bg-white px-6 py-4">
        <h1 className="eh-title text-[clamp(26px,3.6vw,36px)]">{title}</h1>
        <p className="mt-1 text-[#4A4C66]">{children}</p>
      </div>
    </div>
  );
}

export function CreateAdventureClient(props: Props) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const guest = useViewer() === "guest";
  const materials = useApi<MaterialListItem[]>(guest ? null : "/materials?limit=100");
  const [step, setStep] = useState<1 | 2>(props.initialTopic || props.initialMaterialId ? 2 : 1);
  const [mode, setMode] = useState<"material" | "topic">(guest || props.initialTopic || props.subjectName ? "topic" : "material");
  const [topic, setTopic] = useState(props.initialTopic);
  const [materialId, setMaterialId] = useState(props.initialMaterialId);
  const [uploaded, setUploaded] = useState<string | null>(null);
  const [goal, setGoal] = useState<DifficultyLevel>("beginner");
  const [count, setCount] = useState<3 | 4 | 5>(4);
  const [grade, setGrade] = useState<number | null>(props.grade);
  const [busy, setBusy] = useState<"upload" | "create" | null>(null);
  const [error, setError] = useState("");
  const [ongoing, setOngoing] = useState<string | null>(null);
  const energy = useEnergy();
  const empty = energy.data?.left === 0;
  const [overQuota, setOverQuota] = useState(false);
  // Satu ID per isian, supaya klik ganda atau coba lagi tidak membuat dua petualangan.
  const [requestId, setRequestId] = useState(newRequestId);

  const material = materials.data?.find((item) => item.id === materialId);
  const materialName = uploaded ?? material?.fileName ?? t("materi pilihanmu");
  const ready = mode === "topic" ? topic.trim().length >= 3 : materialId !== null;

  function change(update: () => void) {
    update();
    setError("");
    setRequestId(newRequestId());
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (!/\.(pdf|docx|pptx)$/i.test(file.name)) return setError(t("Jenis file ini belum bisa. Pakai PDF, Word, atau PowerPoint."));
    if (file.size > EXAM_CONFIG.MAX_FILE_SIZE) return setError(t("Filenya kebesaran. Maksimal 10 MB."));
    setBusy("upload");
    setError("");
    try {
      const result = await uploadMaterial(file);
      change(() => {
        setMaterialId(result.materialId);
        setUploaded(result.fileName);
      });
      materials.reload();
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setBusy(null);
    }
  }

  async function create() {
    if (grade === null) return setError(t("Pilih kelasnya dulu, ya."));
    setBusy("create");
    setError("");
    try {
      const job = await api<GenerateAdventureAcceptedDTO>("/adventures/generate", {
        method: "POST",
        body: {
          source: mode === "topic" ? { kind: "topic", topic: topic.trim() } : { kind: "material", materialId },
          educationLevel: levelOf(grade),
          grade,
          language: locale,
          difficulty: goal,
          theme: props.theme,
          topicCount: count,
          requestId,
        },
      });
      const href = `/learn/generations/${job.jobId}${props.forTeacher ? "?untuk=guru" : ""}`;
      rememberActiveJob(href);
      router.push(href);
    } catch (failure) {
      if (failure instanceof ApiFailure && failure.status === 409) setOngoing(activeJobHref());
      energy.reload();
      setOverQuota(failure instanceof ApiFailure && failure.status === 429);
      setError(failureMessage(failure));
      setBusy(null);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-white">
        <div className="mx-auto flex w-full max-w-[900px] items-center gap-[18px] p-5 short:py-3">
        <Link href={props.backHref} aria-label={t("Tutup")} className="grid h-12 w-12 place-items-center rounded-[14px] text-[#4A4C66]">
          <X aria-hidden="true" className="h-7 w-7" strokeWidth={3} />
        </Link>
        <Meter label={t("Langkah")} value={step} max={3} className="!h-[18px] flex-1" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[780px] flex-1 flex-col justify-center gap-[26px] px-5 pb-10 pt-2.5">
        {step === 1 ? (
          <>
            <Bubble mood="idle" title={t("Mau belajar dari mana?")}>
              {props.forTeacher ? t("Hasilnya bisa kamu tinjau dan ubah sebelum dibagikan ke kelas.") : t("Aku ubah jadi petualangan buat kamu jelajahi.")}
            </Bubble>
            <Segmented
              label={t("Sumber belajar")}
              value={mode}
              onChange={(value) => change(() => setMode(value))}
              options={[
                { value: "material", label: t("Materi sendiri") },
                { value: "topic", label: t("Tulis topik") },
              ]}
            />
            {mode === "topic" ? (
              <label className="block">
                <span className="mb-1.5 block font-extrabold">{t("Topik{extra}", { extra: props.subjectName ? ` ${t(props.subjectName)}` : "" })}</span>
                <textarea
                  value={topic}
                  maxLength={200}
                  onChange={(event) => change(() => setTopic(event.target.value))}
                  placeholder={t("Contoh: siklus air dan manfaatnya buat makhluk hidup")}
                  className="eh-field"
                />
                <span className="mt-1 block text-base text-[#4A4C66]">{t("{length} dari 200 karakter", { length: topic.length })}</span>
              </label>
            ) : guest ? (
              <div className="flex flex-col items-center gap-4 rounded-[30px] bg-[#F4F1FF] px-6 py-8 text-center">
                <p className="max-w-[26em]">{t("Filemu disimpan di akunmu, jadi masuk dulu ya. Kalau mau langsung coba, tulis topiknya aja.")}</p>
                <SaveLink next="/learn/new" className="eh-btn eh-btn-primary">
                  {t("Masuk atau daftar")}
                </SaveLink>
              </div>
            ) : (
              <>
                <label
                  className={cn(
                    "relative flex cursor-pointer flex-col items-center gap-1.5 rounded-[30px] border-[3px] border-dashed px-5 py-9 text-center focus-within:outline focus-within:outline-4 focus-within:outline-offset-4 focus-within:outline-[#F8B83E]",
                    uploaded ? "border-[#167A4B] bg-[#E5F8EB]" : "border-[#6346D9] bg-[#F4F1FF]"
                  )}
                >
                  <input
                    type="file"
                    accept=".pdf,.docx,.pptx"
                    disabled={busy !== null}
                    onChange={(event) => {
                      void onFile(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                    className="sr-only"
                  />
                  <span className="eh-medal mb-3 grid h-[78px] w-[78px] place-items-center rounded-3xl border-[2.5px] border-[#24243A] bg-[#6346D9] text-white shadow-[0_5px_0_#24243A]">
                    <Upload aria-hidden="true" className="h-10 w-10" strokeWidth={3} />
                  </span>
                  <span role="status" className="eh-title break-words text-[25px]">
                    {busy === "upload" ? t("Lagi dibaca") : (uploaded ?? t("Pilih file"))}
                  </span>
                  <span className="text-[#4A4C66]">
                    {uploaded ? t("Siap. Klik kalau mau ganti file.") : t("PDF, Word, atau PowerPoint, maksimal 10 MB")}
                  </span>
                </label>
                {materials.error ? <FormError>{t("Daftar materi lamamu belum berhasil dibuka. {error}", { error: materials.error })}</FormError> : null}
                {materials.data?.length ? (
                  <fieldset>
                    <legend className="eh-title mb-3 text-2xl">{t("Atau dari pustakamu")}</legend>
                    <div className="grid max-h-[300px] grid-cols-1 gap-2.5 overflow-y-auto p-1 sm:grid-cols-2">
                      {materials.data.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          aria-pressed={item.id === materialId}
                          onClick={() =>
                            change(() => {
                              setMaterialId(item.id);
                              setUploaded(null);
                            })
                          }
                          className="eh-choice flex min-h-[60px] items-center gap-3 px-4 py-2.5"
                        >
                          <FileText aria-hidden="true" className="h-6 w-6 flex-none text-[#4830A9]" />
                          <span className="min-w-0 break-words font-extrabold">{item.fileName}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                ) : null}
              </>
            )}
          </>
        ) : empty && energy.data ? (
          <OutOfEnergy energy={energy.data} />
        ) : (
          <>
            <Bubble mood="thinking" title={t("Mau belajar buat apa?")}>
              {t("Biar jalurnya pas sama kebutuhanmu.")}
            </Bubble>
            <p className="flex flex-wrap items-center gap-x-3 rounded-2xl bg-[#F7F7FC] px-5 py-3">
              <span className="min-w-0 flex-1 break-words">{mode === "topic" ? topic : materialName}</span>
              <button type="button" onClick={() => setStep(1)} className="eh-link min-h-11 cursor-pointer">
                {t("Ganti")}
              </button>
            </p>
            <div role="group" aria-label={t("Tujuan")} className="grid gap-3 sm:grid-cols-2">
              {GOALS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={goal === item.value}
                  onClick={() => change(() => setGoal(item.value))}
                  className="eh-choice px-5 py-4"
                >
                  <span className="eh-title block text-[22px]">{t(item.title)}</span>
                  <span className="block text-base text-[#4A4C66]">{t(item.note)}</span>
                </button>
              ))}
            </div>
            {props.forTeacher || props.grade === null ? (
              <label className="block max-w-[260px]">
                <span className="mb-1.5 block font-extrabold">{t("Untuk kelas")}</span>
                <select
                  value={grade ?? ""}
                  onChange={(event) => change(() => setGrade(event.target.value ? Number(event.target.value) : null))}
                  className="eh-field"
                >
                  <option value="">{t("Pilih kelas")}</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((value) => (
                    <option key={value} value={value}>
                      {t("Kelas {value} {levelOf}", { value, levelOf: levelOf(value) })}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <div>
              <h2 className="eh-title mb-3 text-[25px]">{t("Panjang perjalanan")}</h2>
              <Segmented
                label={t("Jumlah pos")}
                value={count}
                onChange={(value) => change(() => setCount(value))}
                options={([3, 4, 5] as const).map((value) => ({ value, label: t("{value} pos", { value }) }))}
              />
            </div>
            <div aria-hidden="true" className="flex min-h-[104px] flex-wrap items-center justify-center gap-2.5 rounded-[28px] bg-[#C4E7FF] px-[18px] py-5">
              {PREVIEW.slice(0, count).map((theme) => (
                <div key={theme} className="eh-pin w-[112px]">
                  <Art src={`islands/map-${theme}`} className="eh-float" />
                </div>
              ))}
            </div>
          </>
        )}
      </main>

      <footer className="sticky bottom-0 z-10 flex flex-col items-center gap-2 border-t-[2.5px] border-[#DADBEA] bg-white px-5 pb-5 pt-3.5">
        <FormError>{error}</FormError>
        {ongoing && error ? (
          <Link href={ongoing} className="eh-link flex min-h-11 items-center">
            {t("Buka yang sedang disusun")}
          </Link>
        ) : null}
        {guest && overQuota && error ? (
          <SaveLink next="/learn" className="eh-link flex min-h-11 items-center">
            {t("Masuk atau daftar")}
          </SaveLink>
        ) : null}
        {empty && step === 2 ? (
          <div className="flex w-full max-w-[560px] flex-wrap justify-center gap-3 [&>a]:flex-[1_1_200px]">
            {guest ? (
              <SaveLink next="/learn" className="eh-btn eh-btn-primary">
                {t("Masuk, dapat energi lebih banyak")}
              </SaveLink>
            ) : (
              <Link href="/learn/library" className="eh-btn eh-btn-primary">
                {t("Buka petualanganku")}
              </Link>
            )}
            <Link href="/exam/setup" className="eh-btn eh-btn-white">
              {t("Latihan ujian")}
            </Link>
          </div>
        ) : (
        <button
          type="button"
          disabled={!ready || busy !== null}
          onClick={() => (step === 1 ? setStep(2) : void create())}
          className="eh-btn eh-btn-primary eh-btn-lg w-full max-w-[440px]"
        >
          {step === 1 ? t("Lanjut") : busy === "create" ? t("Menyiapkan") : t("Bikin petualangan")}
          {step === 2 && busy === null ? (
            <span className="ml-1 inline-flex items-center gap-0.5 rounded-full bg-white/20 px-2.5 py-0.5 text-base">
              <Zap aria-hidden="true" className="h-4 w-4" strokeWidth={2.6} fill="currentColor" />
              <span className="sr-only">{t("memakai 1 energi")}</span>
              <span aria-hidden="true">1</span>
            </span>
          ) : null}
        </button>
        )}
      </footer>
    </div>
  );
}
