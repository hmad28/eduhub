"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import type {
  JourneyMapDTO,
  LearnerProfileDTO,
  ClassroomSummaryDTO,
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
import { Board, PAGE } from "@/components/kertas/kit";
import { Cut, Diorama, Prop } from "@/components/kertas/parts";
import type { SpriteName } from "@/components/kertas/sprites";
import { FormError, Loaded, Meter, SettingRow, SwitchRow, Sk } from "./ui";
import { LinesSkeleton, SettingRowsSkeleton, WeekSkeleton } from "./PanelLoading";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { thisWeek } from "@/lib/this-week";
import { useT } from "@/components/i18n/LocaleProvider";
import { msg, type Translate } from "@/lib/i18n/translate";
import { localeTag } from "@/lib/i18n/dates";

const TIMEZONES = [
  { value: "Asia/Jakarta", label: msg("WIB, Jakarta") },
  { value: "Asia/Makassar", label: msg("WITA, Makassar") },
  { value: "Asia/Jayapura", label: msg("WIT, Jayapura") },
  { value: "Asia/Singapore", label: msg("Singapura") },
  { value: "UTC", label: "UTC" },
];
const AVATAR_TYPES = ["image/png", "image/jpeg", "image/webp"];

function WeekChart({ rewards }: { rewards: RewardsSummaryDTO }) {
  const t = useT();
  const week = thisWeek(rewards);
  const max = Math.max(...week.map((day) => day.xp), 1);
  const total = week.reduce((sum, day) => sum + day.xp, 0);
  const active = week.filter((day) => day.xp > 0).length;
  return (
    <Board data-watch="1">
      <h2 className="eh-title text-[28px]">{t("XP minggu ini")}</h2>
      <p className="mb-3.5 mt-0.5">{total ? t("{total} XP dari {active} hari belajar.", { total, active }) : t("Belum ada XP. Mulai satu pelajaran, yuk.")}</p>
      <ul className="flex gap-2">
        {week.map((day, index) => (
          <li key={day.label} className={cn("flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5", total ? "h-[214px]" : "h-[90px]")}>
            <span className="font-black">
              {day.xp || <span className="sr-only">0</span>}
              <span className="sr-only"> {t("XP")}</span>
            </span>
            <span
              aria-hidden="true"
              className="k-grow block w-full max-w-[46px] rounded-[10px_10px_4px_4px]"
              style={{ height: day.xp ? 16 + (day.xp / max) * 124 : 7, background: !day.xp ? "#EFE8D6" : day.isToday ? "#D61F78" : "#F39CC6", "--d": `${index * 70}ms` }}
            />
            <span className={cn("text-[15px] font-black", day.isToday && "text-[#B8125F]")}>{t(day.label)}</span>
          </li>
        ))}
      </ul>
    </Board>
  );
}

function TopicSummary({ contexts }: { contexts: LearningContextSummaryDTO[] }) {
  const t = useT();
  const latest = contexts[0];
  const map = useApi<JourneyMapDTO>(latest ? `/learning-contexts/${latest.contextId}/map` : null);
  if (!latest) {
    return (
      <Board>
        <h2 className="eh-title text-[28px]">{t("Petualangan terakhir")}</h2>
        <p className="mb-4 mt-0.5">{t("Belum ada. Hasil latihanmu per topik bakal muncul di sini.")}</p>
        <Link href="/learn" className="eh-btn eh-btn-primary">
          {t("Pilih mapel")}
        </Link>
      </Board>
    );
  }
  return (
    <Board data-watch="1">
      <h2 className="eh-title break-words text-[28px]">{latest.title}</h2>
      <p className="mb-1.5 mt-0.5">{t("Jawaban tepat per topik.")}</p>
      <Loaded state={map} loading={t("Lagi dihitung")} skeleton={<LinesSkeleton />}>
        {(data) => (
          <ul>
            {data.topics.map((topic) => {
              const ratio = topic.observedCount ? topic.correctEquivalent / topic.observedCount : 0;
              const good = ratio >= 0.8;
              return (
                <li key={topic.topicId} className="mt-[15px]">
                  <div className="mb-1.5 flex justify-between gap-3 font-black">
                    <span className="min-w-0 break-words">{topic.title}</span>
                    <span className={cn("flex-none", !topic.observedCount ? "text-[#5B4A80]" : good ? "text-[#167A4B]" : "text-[#8A5200]")}>
                      {topic.observedCount
                        ? t("{count} dari {observedCount}", { count: topic.correctEquivalent.toLocaleString(localeTag(), { maximumFractionDigits: 1 }), observedCount: topic.observedCount })
                        : t("Belum mulai")}
                    </span>
                  </div>
                  <Meter label={topic.title} value={topic.correctEquivalent} max={topic.observedCount} tone={good ? "#2FC98B" : "#FFB020"} track="#E6E0F5" className="!h-3.5" />
                </li>
              );
            })}
          </ul>
        )}
      </Loaded>
    </Board>
  );
}

interface Medal {
  art: SpriteName;
  name: string;
  rule: string;
  earned: boolean;
}

function medalsFrom(t: Translate, rewards: RewardsSummaryDTO, contexts: LearningContextSummaryDTO[], materials: MaterialListItem[]): Medal[] {
  return [
    { art: "md_bintang", name: t("Langkah pertama"), rule: t("Selesaikan 1 aktivitas"), earned: rewards.totalXp > 0 },
    { art: "md_api", name: t("Tiga hari jalan"), rule: t("Belajar 3 hari berturut-turut"), earned: rewards.longestStreakDays >= 3 },
    { art: "md_pulau", name: t("Penakluk pulau"), rule: t("Selesaikan 1 petualangan"), earned: contexts.some((item) => item.completedAt) },
    { art: "md_buku", name: t("Kutu buku"), rule: t("Simpan 5 materi di pustaka"), earned: materials.length >= 5 },
  ];
}

function MedalShelf({ medals }: { medals: Medal[] }) {
  const t = useT();
  return (
    <Board data-watch="1" tone="#FFF6DC">
      <h2 className="eh-title mb-[18px] text-[32px]">{t("Medali")}</h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
        {medals.map((medal, index) => (
          <li key={medal.art} className="k-rise flex flex-col items-center gap-1.5 text-center" style={{ "--d": `${index * 120}ms` }}>
            <div className="w-[112px] md:w-[150px]">
              <Cut name={medal.art} width="100%" style={medal.earned ? undefined : { filter: "grayscale(1) opacity(.5)" }} />
            </div>
            <h3 className="eh-title text-[21px] md:text-[25px]">{medal.name}</h3>
            <p className={cn("text-base font-extrabold leading-snug", medal.earned ? "text-[#167A4B]" : "text-[#5B4A80]")}>{medal.earned ? t("Sudah didapat") : medal.rule}</p>
          </li>
        ))}
      </ul>
    </Board>
  );
}

function PhotoSetting() {
  const t = useT();
  const { data: session, update } = useSession();
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const failed = () => setNote({ ok: false, text: t("Fotonya gagal diunggah. Coba lagi nanti.") });
  const { startUpload, isUploading } = useUploadThing("avatarUploader", {
    onClientUploadComplete: ([first]) => {
      setPhoto(first?.serverData?.url ?? first?.ufsUrl ?? null);
      setNote({ ok: true, text: t("Foto profilmu sudah diganti.") });
      void update();
    },
    onUploadError: failed,
  });

  async function choose(file: File | undefined) {
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) return setNote({ ok: false, text: t("Pakai gambar PNG, JPG, atau WEBP.") });
    if (file.size > 2 * 1024 * 1024) return setNote({ ok: false, text: t("Fotonya kebesaran. Maksimal 2 MB.") });
    setNote(null);
    await startUpload([file]).catch(failed);
  }

  const source = photo ?? session?.user?.image;
  return (
    <div>
      <SettingRow art="av_kucing" photo={source ? <Image src={source} alt={t("Foto profilmu")} width={50} height={50} unoptimized className="h-[50px] w-[50px] rounded-full object-cover" /> : undefined} label={t("Foto profil")} description={session?.user?.email}>
        <button type="button" disabled={isUploading} onClick={() => input.current?.click()} className="eh-btn eh-btn-ink eh-btn-sm flex-none">
          {isUploading ? t("Mengunggah") : t("Ganti")}
        </button>
        <input
          ref={input}
          type="file"
          accept={AVATAR_TYPES.join(",")}
          tabIndex={-1}
          aria-label={t("Pilih foto profil")}
          className="hidden"
          onChange={(event) => {
            void choose(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </SettingRow>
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
  const t = useT();
  const preferences = useApi<UserPreferencesDTO>("/me/preferences");
  const [visible, setVisible] = useState(profile.leaderboardVisible);
  const router = useRouter();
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
      router.refresh();
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid items-start gap-[26px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <Board>
        <h2 className="eh-title mb-2.5 text-[28px]">{t("Belajar")}</h2>
        <PhotoSetting />
        <SettingRow art="rumah" label={t("Kelas")} description={profile.grade ? t("Kelas {grade} {educationLevel}", { grade: profile.grade, educationLevel: profile.educationLevel }) : t("Belum dipilih")}>
          <Link href="/learn/start" className="eh-btn eh-btn-ink eh-btn-sm">
            {profile.grade ? t("Ganti") : t("Pilih")}
          </Link>
        </SettingRow>
        <SwitchRow
          art="bintangB"
          label={t("Ikut peringkat")}
          description={t("Teman lihat nama panggilan, kelas, dan XP mingguanmu")}
          checked={visible}
          disabled={saving}
          onToggle={() => void toggleVisible()}
        />
        <Loaded state={preferences} loading={t("Lagi ambil setelanmu")} skeleton={<SettingRowsSkeleton />}>
          {(data) => (
            <>
              <SwitchRow
                art="r_joget"
                label={t("Suara")}
                description={t("Bunyi saat jawabanmu tepat")}
                checked={data.soundEnabled}
                disabled={saving}
                onToggle={() => void save({ soundEnabled: !data.soundEnabled })}
              />
              <SwitchRow
                art="balon"
                label={t("Kurangi animasi")}
                description={t("Gambar jadi diam semua")}
                checked={data.reducedMotion}
                disabled={saving}
                onToggle={() => void save({ reducedMotion: !data.reducedMotion })}
              />
              <SettingRow art="hai" label={t("Bahasa")} description={t("Dipakai juga saat menyusun petualangan baru")}>
                <LanguageSwitch full signedIn />
              </SettingRow>
              <SettingRow art="matahari" label={t("Zona waktu")} description={t("Buat ngitung hari belajarmu")}>
                <select
                  aria-label={t("Zona waktu")}
                  value={data.timezone}
                  disabled={saving}
                  onChange={(event) => void save({ timezone: event.target.value })}
                  className="eh-field !w-auto max-w-full !text-base max-sm:!w-full"
                >
                  {TIMEZONES.some((zone) => zone.value === data.timezone) ? null : <option value={data.timezone}>{data.timezone}</option>}
                  {TIMEZONES.map((zone) => (
                    <option key={zone.value} value={zone.value}>
                      {t(zone.label)}
                    </option>
                  ))}
                </select>
              </SettingRow>
            </>
          )}
        </Loaded>
        <FormError>{error}</FormError>
      </Board>
      <Board className="flex flex-col gap-4">
        <div className="flex items-end gap-4">
          <Cut name="peti" width={92} />
          <h2 className="eh-title text-[28px]">{t("Privasi")}</h2>
        </div>
        {[
          t("Materi yang kamu unggah cuma bisa kamu lihat. Waktu kamu bikin petualangan, isinya dikirim ke layanan AI buat disusun jadi pelajaran."),
          t("Guru cuma lihat progres tugas kelas, dan nggak melihat riwayat ujianmu. Pesan di chat kelas bisa dibaca guru dan semua anggota kelas."),
          t("EduHub menghitung jumlah kunjungan halaman tanpa cookie dan tanpa mencatat siapa yang membuka."),
        ].map((text) => (
          <p key={text}>{text}</p>
        ))}
        <ul className="border-t-[3px] border-[#EFE8D6]">
          {[
            { href: "/learn/library", label: t("Kelola atau hapus materi") },
            { href: "/privacy", label: t("Kebijakan privasi") },
            { href: "/terms", label: t("Syarat pakai") },
            ...(isTeacher ? [{ href: "/teacher", label: t("Studio guru") }] : []),
            ...(isSuperadmin ? [{ href: "/admin", label: t("Superadmin") }] : []),
          ].map((item) => (
            <li key={item.href} className="border-b-[3px] border-[#EFE8D6]">
              <Link href={item.href} className="eh-link flex min-h-[50px] items-center">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => void signOut({ callbackUrl: "/" })} className="eh-btn eh-btn-ink w-full">
          {t("Keluar dari akun")}
        </button>
      </Board>
    </div>
  );
}

/** Pulau rumah si rubah di halaman profil. */
function HomeIsle() {
  return (
    <div className="mx-auto w-[min(340px,86vw)] flex-none lg:w-[min(480px,38vw)]">
      <Diorama width="100%" ratio="1 / .92">
        <Prop name="pulauH" size={100} x={50} bottom={0} z={-40} />
        <Prop name="cemara1" size={17} x={17} bottom={42} z={-20} delay={100} />
        <Prop name="pohon3" size={17} x={84} bottom={44} z={-20} delay={180} />
        <Prop name="rumah" size={20} x={72} bottom={46} z={-10} delay={240} />
        <Prop name="r_lompat" size={42} x={42} bottom={36} z={40} delay={320} />
        <Prop name="bunga" size={7} x={80} bottom={38} z={50} delay={400} />
      </Diorama>
    </div>
  );
}

/** Kepala halaman turunan profil: tombol balik, judul, dan rubahnya. */
function SubHead({ title, art }: { title: string; art: SpriteName }) {
  const t = useT();
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <Link href="/settings" className="k-stat !px-5">
          {t("Kembali")}
        </Link>
        <h1 className="eh-title mt-4 text-[clamp(40px,5vw,72px)] !leading-none">{title}</h1>
      </div>
      <div className="w-[96px] flex-none md:w-[150px]">
        <Cut name={art} width="100%" />
      </div>
    </div>
  );
}

function Journey({ name, profile }: { name: string; profile: LearnerProfileDTO }) {
  const t = useT();
  const rewards = useApi<RewardsSummaryDTO>("/me/rewards");
  const contexts = useApi<LearningContextSummaryDTO[]>("/learning-contexts");
  const materials = useApi<MaterialListItem[]>("/materials?limit=100");
  const classes = useApi<ClassroomSummaryDTO[]>("/classes");
  const joined = (classes.data ?? []).filter((item) => item.role === "student" && !item.archivedAt).map((item) => item.name).join(", ");
  const medals = rewards.data && contexts.data && materials.data ? medalsFrom(t, rewards.data, contexts.data, materials.data) : null;
  const stats = [
    { label: t("XP"), value: rewards.data?.totalXp, art: "bintangB", width: 46 },
    { label: t("hari belajar"), value: rewards.data?.currentStreakDays, art: "api", width: 34 },
    { label: t("medali"), value: medals?.filter((medal) => medal.earned).length, art: "md_bintang", width: 40 },
  ] as const;
  return (
    <>
      <div data-watch="1" suppressHydrationWarning className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <h1 className="eh-title break-words text-[clamp(52px,7.4vw,110px)] !leading-[.95]">{name}</h1>
          <p className="mb-5 mt-1.5 text-xl font-extrabold">
            {profile.grade ? t("Kelas {grade} {educationLevel}", { grade: profile.grade, educationLevel: profile.educationLevel }) : t("Kelas belum dipilih")}
            {joined ? `, ${joined}` : ""}
          </p>
          <ul className="flex gap-3">
            {stats.map((item) => (
              <li key={item.label} data-board="1" className="k-card flex min-w-0 flex-1 flex-col items-center gap-0.5 px-2 py-3.5 text-center md:flex-none md:flex-row md:gap-2.5 md:px-[22px] md:text-left">
                <Cut name={item.art} width={item.width} />
                <div className="flex min-w-0 flex-col-reverse">
                  <span className="text-[15px] font-black leading-tight">{item.label}</span>
                  <span className="eh-title flex min-h-[34px] items-center text-[30px] !leading-none max-md:justify-center md:text-[36px]">{item.value ?? <Sk className="h-6 w-10" />}</span>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3.5">
            <Link href="/settings?tab=ujian" className="eh-btn eh-btn-gold">
              {t("Riwayat ujian")}
            </Link>
            <Link href="/settings?tab=pengaturan" className="eh-btn eh-btn-white">
              {t("Pengaturan")}
            </Link>
          </div>
        </div>
        <HomeIsle />
      </div>
      <div className="grid items-start gap-[26px] lg:grid-cols-2">
        <Loaded state={rewards} loading={t("Lagi hitung XP")} skeleton={<Board><WeekSkeleton /></Board>}>
          {(data) => <WeekChart rewards={data} />}
        </Loaded>
        <Loaded state={contexts} loading={t("Lagi ambil hasilmu")} skeleton={<Board><LinesSkeleton count={4} /></Board>}>
          {(data) => <TopicSummary contexts={data} />}
        </Loaded>
      </div>
      {medals ? <MedalShelf medals={medals} /> : <Loaded state={materials} skeleton={<Board><LinesSkeleton count={2} /></Board>}>{() => null}</Loaded>}
    </>
  );
}

export function SettingsClient({ name, profile, tab, ...access }: { name: string; profile: LearnerProfileDTO; tab: ProfileTab } & Access) {
  const t = useT();
  return (
    <div className={PAGE}>
      {tab === "perjalanan" ? (
        <Journey name={name} profile={profile} />
      ) : tab === "ujian" ? (
        <>
          <SubHead title={t("Riwayat ujian")} art="r_baca" />
          <ExamHistory />
        </>
      ) : (
        <>
          <SubHead title={t("Pengaturan")} art="r_tulis" />
          <Preferences profile={profile} {...access} />
        </>
      )}
    </div>
  );
}
