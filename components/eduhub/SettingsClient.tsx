"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import type {
  JourneyMapDTO,
  LearnerProfileDTO,
  LearningContextSummaryDTO,
  MaterialListItem,
  RewardsSummaryDTO,
  UserPreferencesDTO,
} from "@/types/eduhub";
import { useUploadThing } from "@/lib/storage/client";
import { cn } from "@/lib/utils";
import { api, failureMessage, useApi } from "./api";
import { applyReducedMotionToDocument, writeLocalPreferences } from "./client-api";
import { ExamHistory } from "./ExamHistory";
import { Art, Cloud, Fox, FormError, Loaded, Meter, Segmented, SwitchRow } from "./ui";

const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const DAY_MS = 86_400_000;
const TIMEZONES = [
  { value: "Asia/Jakarta", label: "WIB, Jakarta" },
  { value: "Asia/Makassar", label: "WITA, Makassar" },
  { value: "Asia/Jayapura", label: "WIT, Jayapura" },
  { value: "Asia/Singapore", label: "Singapura" },
  { value: "UTC", label: "UTC" },
];
const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Tujuh hari Senin sampai Minggu menurut zona waktu murid, lengkap dengan XP hariannya. */
function thisWeek(rewards: RewardsSummaryDTO) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: rewards.timezone }).format(new Date());
  const start = Date.parse(today) - ((new Date(today).getUTCDay() + 6) % 7) * DAY_MS;
  return DAYS.map((label, index) => {
    const day = new Date(start + index * DAY_MS).toISOString().slice(0, 10);
    const xp = rewards.recentEntries.filter((entry) => entry.localDay === day).reduce((sum, entry) => sum + entry.amount, 0);
    return { label, xp, isToday: day === today };
  });
}

function WeekChart({ rewards }: { rewards: RewardsSummaryDTO }) {
  const week = thisWeek(rewards);
  const max = Math.max(...week.map((day) => day.xp), 1);
  const total = week.reduce((sum, day) => sum + day.xp, 0);
  const active = week.filter((day) => day.xp > 0).length;
  return (
    <section>
      <h2 className="eh-title text-[27px]">Minggu ini</h2>
      <p className="mb-4 text-[#4A4C66]">{total ? `${total} XP dari ${active} hari belajar.` : "Belum ada XP. Mulai satu pelajaran, yuk."}</p>
      <ul className="flex gap-1.5">
        {week.map((day, index) => (
          <li key={day.label} className="flex h-[190px] min-w-0 flex-1 flex-col items-center justify-end gap-1.5 text-base">
            <span className="font-black">
              {day.xp || <span className="sr-only">0</span>}
              <span className="sr-only"> XP</span>
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "block w-full max-w-[46px] rounded-xl",
                day.xp ? "eh-grow border-[2.5px] border-[#24243A]" : "bg-[#ECEDF5]",
                day.xp && (day.isToday ? "bg-[#6346D9]" : "bg-[#A998F5]")
              )}
              style={{ height: day.xp ? 20 + (day.xp / max) * 105 : 10, animationDelay: `${index * 0.08}s` }}
            />
            <span className={day.isToday ? "font-black text-[#4830A9]" : "text-[#4A4C66]"}>{day.label}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TopicSummary({ contexts }: { contexts: LearningContextSummaryDTO[] }) {
  const latest = contexts[0];
  const map = useApi<JourneyMapDTO>(latest ? `/learning-contexts/${latest.contextId}/map` : null);
  if (!latest) {
    return (
      <section>
        <h2 className="eh-title text-[27px]">Petualangan terakhir</h2>
        <p className="mb-4 text-[#4A4C66]">Belum ada. Hasil latihanmu per topik bakal muncul di sini.</p>
        <Link href="/learn" className="eh-btn eh-btn-primary">
          Pilih mapel
        </Link>
      </section>
    );
  }
  return (
    <section>
      <h2 className="eh-title text-[27px]">{latest.title}</h2>
      <p className="mb-4 text-[#4A4C66]">Jawaban tepat per topik.</p>
      <Loaded state={map} loading="Lagi dihitung">
        {(data) => (
          <ul className="flex flex-col gap-4">
            {data.topics.map((topic) => {
              const ratio = topic.observedCount ? topic.correctEquivalent / topic.observedCount : 0;
              const good = ratio >= 0.8;
              return (
                <li key={topic.topicId}>
                  <div className="mb-1.5 flex justify-between gap-3 font-extrabold">
                    <span>{topic.title}</span>
                    <span className={cn("flex-none", !topic.observedCount ? "text-[#5A5D75]" : good ? "text-[#167A4B]" : "text-[#8B530C]")}>
                      {topic.observedCount
                        ? `${topic.correctEquivalent.toLocaleString("id-ID", { maximumFractionDigits: 1 })} dari ${topic.observedCount}`
                        : "Belum mulai"}
                    </span>
                  </div>
                  <Meter label={topic.title} value={topic.correctEquivalent} max={topic.observedCount} tone={good ? "#3CCB82" : "#F8B83E"} className="!h-3.5" />
                </li>
              );
            })}
          </ul>
        )}
      </Loaded>
    </section>
  );
}

interface Medal {
  id: string;
  name: string;
  rule: string;
  earned: boolean;
}

function medalsFrom(rewards: RewardsSummaryDTO, contexts: LearningContextSummaryDTO[], materials: MaterialListItem[]): Medal[] {
  return [
    { id: "first-step", name: "Langkah pertama", rule: "Selesaikan 1 aktivitas", earned: rewards.totalXp > 0 },
    { id: "streak", name: "Tiga hari jalan", rule: "Belajar 3 hari berturut-turut", earned: rewards.longestStreakDays >= 3 },
    { id: "island", name: "Penakluk pulau", rule: "Selesaikan 1 petualangan", earned: contexts.some((item) => item.completedAt) },
    { id: "reader", name: "Kutu buku", rule: "Simpan 5 materi di pustaka", earned: materials.length >= 5 },
  ];
}

function MedalShelf({ medals }: { medals: Medal[] }) {
  return (
    <section>
      <h2 className="eh-title mb-4 text-[27px]">Medali</h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4">
        {medals.map((medal) => (
          <li key={medal.id} className="text-center">
            <div className="mx-auto w-[88px]">
              <Art src={`medals/${medal.id}${medal.earned ? "" : "-locked"}`} className={medal.earned ? "eh-medal" : undefined} />
            </div>
            <div className="eh-title mt-2 text-xl">{medal.name}</div>
            <div className={cn("text-base", medal.earned ? "font-extrabold text-[#167A4B]" : "text-[#4A4C66]")}>{medal.earned ? "Sudah didapat" : medal.rule}</div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PhotoSetting() {
  const { data: session, update } = useSession();
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const failed = () => setNote({ ok: false, text: "Fotonya gagal diunggah. Coba lagi nanti." });
  const { startUpload, isUploading } = useUploadThing("avatarUploader", {
    onClientUploadComplete: ([first]) => {
      setPhoto(first?.serverData?.url ?? first?.ufsUrl ?? null);
      setNote({ ok: true, text: "Foto profilmu sudah diganti." });
      void update();
    },
    onUploadError: failed,
  });

  async function choose(file: File | undefined) {
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) return setNote({ ok: false, text: "Pakai gambar PNG, JPG, atau WEBP." });
    if (file.size > 2 * 1024 * 1024) return setNote({ ok: false, text: "Fotonya kebesaran. Maksimal 2 MB." });
    setNote(null);
    await startUpload([file]).catch(failed);
  }

  const source = photo ?? session?.user?.image;
  return (
    <div className="border-b-2 border-[#ECEDF5] py-4">
      <div className="flex items-center justify-between gap-5">
        <div className="flex min-w-0 items-center gap-4">
          {source ? (
            <Image src={source} alt="Foto profilmu" width={56} height={56} unoptimized className="h-14 w-14 flex-none rounded-full border-[2.5px] border-[#24243A] object-cover" />
          ) : null}
          <div className="min-w-0">
            <div className="text-lg font-black">Foto profil</div>
            <div className="break-words text-base text-[#4A4C66]">{session?.user?.email}</div>
          </div>
        </div>
        <button type="button" disabled={isUploading} onClick={() => input.current?.click()} className="eh-btn eh-btn-white eh-btn-sm flex-none">
          {isUploading ? "Mengunggah" : "Ganti"}
        </button>
        <input
          ref={input}
          type="file"
          accept={AVATAR_TYPES.join(",")}
          tabIndex={-1}
          aria-label="Pilih foto profil"
          className="hidden"
          onChange={(event) => {
            void choose(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      <p role="status" className={cn("font-extrabold", note?.ok ? "text-[#0F5A37]" : "text-[#96203A]")}>
        {note?.text}
      </p>
    </div>
  );
}

export type ProfileTab = "perjalanan" | "ujian" | "pengaturan";

interface Access {
  isTeacher: boolean;
  isSuperadmin: boolean;
}

function Preferences({ profile, isTeacher, isSuperadmin }: { profile: LearnerProfileDTO } & Access) {
  const preferences = useApi<UserPreferencesDTO>("/me/preferences");
  const [visible, setVisible] = useState(profile.leaderboardVisible);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(patch: Partial<UserPreferencesDTO>) {
    setSaving(true);
    setError("");
    try {
      const next = await api<UserPreferencesDTO>("/me/preferences", { method: "PATCH", body: patch });
      preferences.mutate(() => next);
      writeLocalPreferences(next);
      applyReducedMotionToDocument(next.reducedMotion);
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisible() {
    setSaving(true);
    setError("");
    try {
      const next = await api<LearnerProfileDTO>("/me/profile", { method: "PATCH", body: { leaderboardVisible: !visible } });
      setVisible(next.leaderboardVisible);
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex max-w-[640px] flex-col gap-9">
      <section>
        <h2 className="eh-title text-[27px]">Belajar</h2>
        <PhotoSetting />
        <div className="flex items-center justify-between gap-5 border-b-2 border-[#ECEDF5] py-4">
          <div>
            <div className="text-lg font-black">Kelas</div>
            <div className="text-base text-[#4A4C66]">
              {profile.grade ? `Kelas ${profile.grade} ${profile.educationLevel}` : "Belum dipilih"}
            </div>
          </div>
          <Link href="/learn/start" className="eh-btn eh-btn-white eh-btn-sm">
            {profile.grade ? "Ganti" : "Pilih"}
          </Link>
        </div>
        <SwitchRow
          label="Ikut peringkat"
          description="Teman lihat nama panggilan, kelas, dan XP mingguanmu"
          checked={visible}
          disabled={saving}
          onToggle={() => void toggleVisible()}
        />
        <Loaded state={preferences} loading="Lagi ambil setelanmu">
          {(data) => (
            <>
              <SwitchRow
                label="Suara"
                description="Bunyi saat jawabanmu tepat"
                checked={data.soundEnabled}
                disabled={saving}
                onToggle={() => void save({ soundEnabled: !data.soundEnabled })}
              />
              <SwitchRow
                label="Kurangi animasi"
                description="Gambar jadi diam semua"
                checked={data.reducedMotion}
                disabled={saving}
                onToggle={() => void save({ reducedMotion: !data.reducedMotion })}
              />
              <label className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-4">
                <span>
                  <span className="block text-lg font-black">Zona waktu</span>
                  <span className="block text-base text-[#4A4C66]">Buat ngitung hari belajarmu</span>
                </span>
                <select
                  value={data.timezone}
                  disabled={saving}
                  onChange={(event) => void save({ timezone: event.target.value })}
                  className="eh-field !w-auto max-w-full !text-base max-sm:!w-full"
                >
                  {TIMEZONES.some((zone) => zone.value === data.timezone) ? null : <option value={data.timezone}>{data.timezone}</option>}
                  {TIMEZONES.map((zone) => (
                    <option key={zone.value} value={zone.value}>
                      {zone.label}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </Loaded>
        <FormError>{error}</FormError>
      </section>
      <section>
        <h2 className="eh-title mb-2 text-[27px]">Privasi</h2>
        <p className="text-[#4A4C66]">
          Materi yang kamu unggah cuma bisa kamu lihat. Waktu kamu bikin petualangan, isinya dikirim ke layanan AI buat disusun
          jadi pelajaran. Guru cuma lihat progres tugas
          kelas, dan nggak melihat riwayat ujianmu. Pesan di chat kelas bisa dibaca guru dan semua anggota kelas. EduHub menghitung jumlah kunjungan halaman tanpa cookie dan tanpa mencatat siapa yang membuka.
        </p>
        <Link href="/learn/library" className="eh-link mt-2 inline-flex min-h-11 items-center">
          Kelola atau hapus materi
        </Link>
      </section>
      {isTeacher || isSuperadmin ? (
        <section className="flex flex-wrap gap-3">
          {isTeacher ? (
            <Link href="/teacher" className="eh-btn eh-btn-white max-sm:w-full">
              Studio guru
            </Link>
          ) : null}
          {isSuperadmin ? (
            <Link href="/admin" className="eh-btn eh-btn-white max-sm:w-full">
              Superadmin
            </Link>
          ) : null}
        </section>
      ) : null}
      <button type="button" onClick={() => void signOut({ callbackUrl: "/" })} className="eh-btn eh-btn-white self-start max-sm:w-full">
        Keluar dari akun
      </button>
    </div>
  );
}

export function SettingsClient({
  name,
  profile,
  initialTab,
  ...access
}: {
  name: string;
  profile: LearnerProfileDTO;
  initialTab: ProfileTab;
} & Access) {
  const [tab, setTab] = useState(initialTab);
  const rewards = useApi<RewardsSummaryDTO>("/me/rewards");
  const contexts = useApi<LearningContextSummaryDTO[]>("/learning-contexts");
  const materials = useApi<MaterialListItem[]>("/materials?limit=100");
  const medals =
    rewards.data && contexts.data && materials.data ? medalsFrom(rewards.data, contexts.data, materials.data) : null;
  const stats = [
    { label: "XP", value: rewards.data?.totalXp, tone: "text-[#8B530C]" },
    { label: "hari belajar", value: rewards.data?.currentStreakDays, tone: "text-[#B52E47]" },
    { label: "medali", value: medals?.filter((medal) => medal.earned).length, tone: "text-[#4830A9]" },
  ];

  return (
    <div>
      <section className="relative overflow-clip bg-[#C4E7FF]">
        <Cloud className="right-[4%] top-8 w-36" />
        <div className="relative mx-auto flex max-w-[940px] flex-wrap items-center gap-x-9 gap-y-3 px-5 pb-7 pt-7 md:px-7">
          <div className="relative w-[min(250px,60%)] flex-none max-sm:mx-auto">
            <Art src="islands/meadow" className="eh-float" priority />
            <div className="absolute -top-5 left-[33%] w-[34%]">
              <Fox />
            </div>
          </div>
          <div className="min-w-0 flex-[1_1_300px]">
            <h1 className="eh-title break-words text-[clamp(34px,4.6vw,50px)]">{name}</h1>
            <p className="text-[#2D4256]">{profile.grade ? `Kelas ${profile.grade} ${profile.educationLevel}` : "Kelas belum dipilih"}</p>
            <dl className="mt-3.5 flex max-w-[430px] rounded-[20px] border-[2.5px] border-[#24243A] bg-white py-3 shadow-[0_5px_0_#24243A]">
              {stats.map((item) => (
                <div key={item.label} className="flex min-w-0 flex-1 flex-col-reverse items-center px-1 text-center">
                  <dt className="text-base">{item.label}</dt>
                  <dd className={cn("eh-title text-[30px]", item.tone)}>{item.value ?? <span className="text-[#A9ABC4]">...</span>}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
      <div className="mx-auto flex max-w-[940px] flex-col gap-8 px-5 pb-14 pt-7 md:px-7">
        <Segmented
          label="Bagian profil"
          value={tab}
          onChange={setTab}
          options={[
            { value: "perjalanan", label: "Perjalanan" },
            { value: "ujian", label: "Riwayat" },
            { value: "pengaturan", label: "Pengaturan" },
          ]}
        />
        {tab === "perjalanan" ? (
          <>
            <div className="grid gap-x-12 gap-y-9 lg:grid-cols-2">
              <Loaded state={rewards} loading="Lagi hitung XP">
                {(data) => <WeekChart rewards={data} />}
              </Loaded>
              <Loaded state={contexts} loading="Lagi ambil hasilmu">
                {(data) => <TopicSummary contexts={data} />}
              </Loaded>
            </div>
            {medals ? <MedalShelf medals={medals} /> : <Loaded state={materials}>{() => null}</Loaded>}
          </>
        ) : tab === "ujian" ? (
          <ExamHistory />
        ) : (
          <Preferences profile={profile} {...access} />
        )}
      </div>
    </div>
  );
}
