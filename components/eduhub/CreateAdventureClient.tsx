"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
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
import { READY_TOPIC_CARDS, type ReadyTopicCard } from "@/lib/adventure/ready-topic-cards";
import { Board, ISLES } from "@/components/kertas/kit";
import { PaperPage } from "@/components/kertas/PaperPage";
import { Cut } from "@/components/kertas/parts";
import type { SpriteName } from "@/components/kertas/sprites";
import { Fox, FormError, Segmented, SubjectIcon, type FoxMood } from "./ui";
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
const BOOKS: SpriteName[] = ["tegakH", "tegakM", "tegakU", "tegakB", "tegakK"];
const levelOf = (grade: number): EducationLevel => (grade <= 6 ? "SD" : grade <= 9 ? "SMP" : "SMA");

function Bubble({ mood, title, children }: { mood: FoxMood; title: string; children: string }) {
  return (
    <div className="flex items-end gap-2 md:gap-6">
      <div className="w-[116px] flex-none md:w-[200px]">
        <Fox mood={mood} />
      </div>
      <div data-board="1" className="k-card min-w-0 flex-1 !rounded-[28px_28px_28px_8px] px-5 py-[18px] md:!rounded-[34px_34px_34px_8px] md:px-9 md:py-7">
        <h1 className="eh-title text-[clamp(28px,3.4vw,48px)] !leading-[1.05]">{title}</h1>
        <p className="mt-1.5 text-[17px] font-extrabold leading-snug md:text-xl">{children}</p>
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

  const readyTopics = READY_TOPIC_CARDS.filter((card) => locale === "id" && (grade === null || (grade >= card.grades[0] && grade <= card.grades[1])));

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

  async function create(readyTopic?: ReadyTopicCard) {
    const forGrade = grade ?? readyTopic?.grades[0] ?? null;
    if (forGrade === null) return setError(t("Pilih kelasnya dulu, ya."));
    setBusy("create");
    setError("");
    try {
      const job = await api<GenerateAdventureAcceptedDTO>("/adventures/generate", {
        method: "POST",
        body: {
          source: readyTopic ? { kind: "topic", topic: readyTopic.title } : mode === "topic" ? { kind: "topic", topic: topic.trim() } : { kind: "material", materialId },
          educationLevel: levelOf(forGrade),
          grade: forGrade,
          language: locale,
          difficulty: goal,
          theme: props.theme,
          topicCount: readyTopic ? 4 : count,
          requestId: readyTopic ? newRequestId() : requestId,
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
    <PaperPage papers={["#FF2E63", "#FF5C4D", "#FF8A3D"]} phase={3.3} bare>
      <main className="mx-auto flex w-full max-w-[980px] flex-1 flex-col gap-[22px] px-[18px] pb-8 pt-[18px] md:px-[30px] md:pb-[60px] md:pt-9">
        <div>
          {step === 1 ? (
            <Link href={props.backHref} className="k-stat !px-5">
              {t("Kembali")}
            </Link>
          ) : (
            <button type="button" onClick={() => setStep(1)} className="k-stat cursor-pointer !px-5">
              {t("Kembali")}
            </button>
          )}
        </div>
        {step === 1 ? (
          <>
            <Bubble mood="teach" title={t("Mau belajar dari mana?")}>
              {props.forTeacher ? t("Hasilnya bisa kamu tinjau dan ubah sebelum dibagikan ke kelas.") : t("Nanti aku ubah jadi pulau buat kamu jelajahi.")}
            </Bubble>
            <Board className="flex flex-col gap-[22px] md:!px-[38px] md:!py-8">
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
                  className="eh-field !min-h-[110px] !text-xl"
                />
                <span className="mt-1 block text-base">{t("{length} dari 200 karakter", { length: topic.length })}</span>
              </label>
            ) : guest ? (
              <div className="flex flex-col items-center gap-4 rounded-[30px] bg-[#F3EEFF] px-6 py-8 text-center">
                <p className="max-w-[26em]">{t("Filemu disimpan di akunmu, jadi masuk dulu ya. Kalau mau langsung coba, tulis topiknya aja.")}</p>
                <SaveLink next="/learn/new" className="eh-btn eh-btn-primary">
                  {t("Masuk atau daftar")}
                </SaveLink>
              </div>
            ) : (
              <>
                <label
                  className={cn(
                    "relative flex cursor-pointer flex-col items-center gap-2 rounded-[30px] border-[5px] border-dashed px-5 py-7 text-center focus-within:outline focus-within:outline-4 focus-within:outline-offset-4 focus-within:outline-[#24143F]",
                    uploaded ? "border-[#167A4B] bg-[#DFF8E8]" : "border-[#5B2BE0] bg-[#F3EEFF]"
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
                  <Cut name="kasRp" width={160} className={busy === "upload" ? "k-hop" : undefined} />
                  <span role="status" className="eh-title max-w-full break-words text-[32px]">
                    {busy === "upload" ? t("Lagi dibaca") : (uploaded ?? t("Pilih file"))}
                  </span>
                  <span className="font-extrabold">
                    {uploaded ? t("Siap. Klik kalau mau ganti file.") : t("PDF, Word, atau PowerPoint, maksimal 10 MB")}
                  </span>
                </label>
                {materials.error ? <FormError>{t("Daftar materi lamamu belum berhasil dibuka. {error}", { error: materials.error })}</FormError> : null}
                {materials.data?.length ? (
                  <fieldset>
                    <legend className="eh-title mb-3 text-[26px]">{t("Atau ambil dari pustakamu")}</legend>
                    <div className="grid max-h-[420px] grid-cols-1 gap-3.5 overflow-y-auto p-1 pb-4 sm:grid-cols-2">
                      {materials.data.map((item, index) => (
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
                          className="eh-choice flex min-h-[78px] items-center gap-3.5 px-4 py-2.5"
                        >
                          <Cut name={BOOKS[index % BOOKS.length]} width={40} />
                          <span className="min-w-0 break-words font-black">{item.fileName}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                ) : null}
              </>
            )}
            </Board>
            {readyTopics.length ? (
              <section aria-labelledby="topik-siap" className="mt-2">
                <h2 id="topik-siap" className="eh-title text-[32px]">{t("Mau langsung mulai?")}</h2>
                <p className="mb-3.5 text-lg font-extrabold">{t("Topik ini sudah jadi. Kebuka dalam beberapa detik dan nggak pakai energi.")}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {readyTopics.map((card) => (
                    <button key={card.id} type="button" disabled={busy !== null} onClick={() => void create(card)} className="eh-choice flex min-h-[72px] items-center gap-3.5 px-4 py-3">
                      <SubjectIcon id={card.icon} size={50} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-black leading-snug">{card.title}</span>
                        <span className="block text-base">{t("{subject}, 4 pos", { subject: t(card.subject) })}</span>
                      </span>
                      <ChevronRight aria-hidden="true" className="h-6 w-6 flex-none text-[#4A1FB8]" strokeWidth={3} />
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        ) : empty && energy.data ? (
          <OutOfEnergy energy={energy.data} />
        ) : (
          <>
            <Bubble mood="write" title={t("Mau belajar buat apa?")}>
              {t("Biar jalurnya pas sama kebutuhanmu.")}
            </Bubble>
            <Board className="flex flex-col gap-[22px] md:!px-[38px] md:!py-8">
            <p className="flex flex-wrap items-center gap-x-3 rounded-[20px] bg-[#F3EEFF] px-5 py-2 font-extrabold">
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
                  <span className="block text-base">{t(item.note)}</span>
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
            <div aria-hidden="true" className="flex min-h-[118px] flex-wrap items-center justify-center gap-2.5 rounded-[26px] bg-[#45BBFF] px-[18px] py-5">
              {ISLES.slice(0, count).map((isle) => (
                <div key={isle} className="eh-pin w-[112px]">
                  <Cut name={isle} width="100%" className="k-float" />
                </div>
              ))}
            </div>
            </Board>
          </>
        )}
      {/* Menempel di bawah layar HP begitu isiannya siap. Sebelum itu jangan menutupi pilihannya. */}
      <div className={cn("z-10 -mx-[18px] flex flex-col gap-2.5 px-[18px] pb-[calc(14px+env(safe-area-inset-bottom))] pt-1 md:static md:mx-0 md:items-end md:p-0", (ready || error) && "sticky bottom-0")}>
        {error ? <div className="rounded-2xl bg-white px-4 py-2 shadow-[0_5px_0_rgb(36_20_63/.18)]">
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
        </div> : null}
        {empty && step === 2 ? (
          <div className="flex w-full flex-wrap justify-center gap-3 [&>a]:flex-[1_1_200px]">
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
          <div className="flex flex-col gap-x-[26px] gap-y-2.5 md:flex-row md:items-center">
            {energy.data ? (
              <span className={cn("inline-flex items-center justify-center gap-2 font-black max-md:self-center max-md:rounded-full max-md:bg-white max-md:px-4 max-md:py-1.5 max-md:shadow-[0_4px_0_rgb(36_20_63/.18)]", step === 1 && "max-md:hidden")}>
                <Cut name="petir" width={20} />
                {t("Memakai 1 dari {left} energimu", { left: energy.data.left })}
              </span>
            ) : null}
            <button type="button" disabled={!ready || busy !== null} onClick={() => (step === 1 ? setStep(2) : void create())} className="eh-btn eh-btn-primary eh-btn-lg !min-h-16 !px-11 !text-[22px]">
              {step === 1 ? t("Lanjut") : busy === "create" ? t("Menyiapkan") : t("Bangun pulaunya")}
            </button>
          </div>
        )}
      </div>
      </main>
    </PaperPage>
  );
}
