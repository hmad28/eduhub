"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import { ArrowDown, ArrowRight, ArrowUp, ChartColumn, Compass, Flag, LayoutDashboard, LogOut, RefreshCw, School, UserRound, Users as UsersIcon } from "lucide-react";
import type { AdminChatReportDTO, AdminDayDTO, AdminNewUserDTO, AdminOverviewDTO, AdminRangeDays, ChatReportReason } from "@/types/eduhub";
import { useT } from "@/components/i18n/LocaleProvider";
import { localeTag } from "@/lib/i18n/dates";
import { msg, type Translate } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import { api, failureMessage, useApi } from "../api";
import { SideLink } from "../AppShell";
import { Logo } from "../Logo";
import { StatsSkeleton } from "../PanelLoading";
import { FormError, Loaded, Segmented } from "../ui";
import { DailyChart, number, SERIES, ShareList, shortDay, Sparkline, totalOf, type Series } from "./charts";

const TABS = [
  { id: "ringkasan", label: msg("Ringkasan"), icon: LayoutDashboard },
  { id: "trafik", label: msg("Trafik"), icon: ChartColumn },
  { id: "pengguna", label: msg("Pengguna"), icon: UserRound },
  { id: "kelas", label: msg("Kelas"), icon: UsersIcon },
  { id: "laporan", label: msg("Laporan chat"), icon: Flag },
] as const;
type TabId = (typeof TABS)[number]["id"];

const hrefOf = (tab: TabId) => (tab === "ringkasan" ? "/admin" : `/admin?tab=${tab}`);
const when = (iso: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) =>
  new Date(iso).toLocaleString(localeTag(), { ...options, timeZone: "Asia/Jakarta" });
const sumOf = (days: AdminDayDTO[], series: Series[]) => days.reduce((sum, day) => sum + totalOf(day, series), 0);
const trackedDays = (data: AdminOverviewDTO) => data.days.filter((day) => data.trackedFrom !== null && day.day >= data.trackedFrom);

function Card({ title, note, action, className, children }: { title: string; note?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={cn("flex min-h-0 min-w-0 flex-col rounded-[18px] border-[1.5px] border-[#DADBEA] bg-white p-4 lg:px-5", className)}>
      <div className="mb-3 flex flex-none items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="eh-title text-[19px]">{title}</h2>
          {note ? <p className="text-[15px] leading-snug text-[#4A4C66]">{note}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Isi kartu yang bisa lebih panjang dari kartunya. Di layar lebar yang bergulir isinya, bukan halamannya. */
function Scroll({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div tabIndex={0} role="group" aria-label={label} className="-mx-2 min-h-0 flex-1 rounded-lg px-2 lg:overflow-y-auto lg:[scrollbar-width:thin]">
      {children}
    </div>
  );
}

function More({ tab, label }: { tab: TabId; label: string }) {
  const t = useT();
  return (
    <Link href={hrefOf(tab)} aria-label={label} className="-my-2.5 flex min-h-11 min-w-11 flex-none items-center justify-end gap-1 text-[15px] font-extrabold text-[#4830A9] hover:underline">
      <span className="lg:max-[1420px]:sr-only">{t("Detail")}</span>
      <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={3} />
    </Link>
  );
}

/** Persen cuma ditulis kalau ada pembandingnya. Dari nol tidak punya persen. */
function Delta({ now, before, range }: { now: number; before: number | null; range: number }) {
  const t = useT();
  if (before === null) return <span className="text-[15px] text-[#5A5D75]">{t("Belum ada pembanding")}</span>;
  const change = before ? Math.round(((now - before) / before) * 100) : null;
  const Icon = now > before ? ArrowUp : now < before ? ArrowDown : null;
  return (
    <span className="flex flex-wrap items-center gap-x-1 text-[15px] text-[#5A5D75]" title={t("{range} hari sebelumnya: {number}", { range, number: number(before) })}>
      {Icon && change !== null ? (
        <span className={cn("inline-flex items-center gap-0.5 font-black tabular-nums", now > before ? "text-[#167A4B]" : "text-[#96203A]")}>
          <Icon aria-hidden="true" className="h-4 w-4" strokeWidth={3.2} />
          <span className="sr-only">{now > before ? t("naik") : t("turun")}</span>
          {Math.abs(change)}%
        </span>
      ) : null}
      {change === null ? t("sebelumnya {number}", { number: number(before) }) : t("dari {number}", { number: number(before) })}
    </span>
  );
}

function Kpi({ label, value, spark, color, children }: { label: string; value: number; spark?: number[]; color?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 justify-between gap-3 rounded-[18px] border-[1.5px] border-[#DADBEA] bg-white px-4 py-3 xl:max-2xl:px-3.5">
      <div className="min-w-0">
        <dt className="text-[15px] font-extrabold leading-tight text-[#4A4C66]">{label}</dt>
        <dd>
          <span className="eh-title mt-1 block text-[30px] !leading-none tabular-nums">{number(value)}</span>
          <span className="mt-1 block text-[15px] leading-tight text-[#5A5D75]">{children}</span>
        </dd>
      </div>
      {spark ? (
        <span className="hidden w-[34%] max-w-[90px] flex-none self-end pb-1 2xl:block">
          <Sparkline values={spark} color={color ?? "#6346D9"} />
        </span>
      ) : null}
    </div>
  );
}

function Facts({ rows }: { rows: { label: string; value: number; note?: string }[] }) {
  return (
    <dl className="-my-2 divide-y-[1.5px] divide-[#ECEDF5]">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between gap-4 py-2">
          <dt className="min-w-0">
            <span className="block font-bold leading-snug">{row.label}</span>
            {row.note ? <span className="block text-[15px] leading-snug text-[#5A5D75]">{row.note}</span> : null}
          </dt>
          <dd className="eh-title flex-none text-[22px] tabular-nums">{number(row.value)}</dd>
        </div>
      ))}
    </dl>
  );
}

const CHARTS = {
  visitors: { title: msg("Pengunjung per hari") },
  signups: { title: msg("Akun baru per hari") },
  active: { title: msg("Murid aktif per hari") },
} as const;
type ChartId = keyof typeof CHARTS;

function chartNote(t: Translate, id: ChartId, data: AdminOverviewDTO): string {
  const range = data.days.length;
  if (id === "signups") return t("{number} akun baru dalam {range} hari", { number: number(sumOf(data.days, SERIES.signups)), range });
  if (id === "active") return t("{number} murid dalam {range} hari", { number: number(data.activeStudents), range });
  const tracked = trackedDays(data);
  if (!tracked.length) return t("Belum ada kunjungan tercatat.");
  return t("Rata-rata {number} per hari, dicatat {count} hari", { number: number(Math.round(sumOf(tracked, SERIES.visitors) / tracked.length)), count: tracked.length });
}

function ChartCard({ data, id, compact, className }: { data: AdminOverviewDTO; id: ChartId; compact?: boolean; className?: string }) {
  const t = useT();
  return (
    <Card title={t(CHARTS[id].title)} note={chartNote(t, id, data)} className={className}>
      <DailyChart compact={compact} key={`${id}-${data.days.length}`} title={t(CHARTS[id].title)} days={data.days} series={SERIES[id]} trackedFrom={id === "visitors" ? data.trackedFrom : undefined} />
    </Card>
  );
}

function UserList({ users, compact }: { users: AdminNewUserDTO[]; compact?: boolean }) {
  const t = useT();
  const classOf = (user: AdminNewUserDTO) => (user.grade ? t("Kelas {grade} {educationLevel}", { grade: user.grade, educationLevel: user.educationLevel }) : t("Belum pilih kelas"));
  if (!users.length) return <p className="text-[#4A4C66]">{t("Belum ada yang daftar.")}</p>;
  return (
    <ul className="-my-2 divide-y-[1.5px] divide-[#ECEDF5]">
      {users.map((user) => (
        <li key={user.id} className="flex items-center justify-between gap-3 py-2 leading-snug">
          <div className="min-w-0">
            <p className="truncate font-extrabold">{user.name}</p>
            <p className="truncate text-[15px] text-[#5A5D75]">
              {compact ? null : <span className="max-sm:hidden">{user.maskedEmail}, </span>}
              {classOf(user)}
            </p>
          </div>
          <div className="flex-none text-right text-[15px] text-[#5A5D75]">
            <p>{when(user.createdAt, compact ? { day: "numeric", month: "short" } : undefined)}</p>
            <p>{user.method === "google" ? t("Google") : t("Email")}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ClassList({ classes }: { classes: AdminOverviewDTO["largestClasses"] }) {
  const t = useT();
  if (!classes.length) return <p className="text-[#4A4C66]">{t("Belum ada kelas.")}</p>;
  return (
    <ul className="-my-2 divide-y-[1.5px] divide-[#ECEDF5]">
      {classes.map((item) => (
        <li key={item.id} className="flex items-center justify-between gap-4 py-2 leading-snug">
          <div className="min-w-0">
            <p className="truncate font-extrabold">{item.name}</p>
            <p className="truncate text-[15px] text-[#5A5D75]">{item.teacherName}</p>
          </div>
          <p className="flex-none tabular-nums">{t("{count} murid", { count: number(item.studentCount) })}</p>
        </li>
      ))}
    </ul>
  );
}

// Baris kartu membagi sisa tinggi layar. Kalau layarnya terlalu pendek, panelnya bergulir seperti biasa.
const GRID = "grid min-h-0 gap-3 lg:flex-1 lg:grid-cols-12";
const percent = (t: Translate, part: number, whole: number) => (whole ? t("{round}% dari semua murid", { round: Math.round((part / whole) * 100) }) : t("Belum ada murid"));

function Summary({ data }: { data: AdminOverviewDTO }) {
  const t = useT();
  const range = data.days.length;
  const waiting = data.chatReports.length;
  const signups = sumOf(data.days, SERIES.signups);
  const { people, previous } = data;
  const empty = t("Belum ada kunjungan tercatat.");
  return (
    <>
      {waiting ? (
        <Link href={hrefOf("laporan")} className="flex min-h-11 flex-none items-center gap-3 rounded-[14px] border-[1.5px] border-[#E9B949] bg-[#FFF1D8] px-4 text-[#6E3F05] hover:border-[#8B530C]">
          <Flag aria-hidden="true" className="h-5 w-5 flex-none" strokeWidth={2.8} />
          <span className="min-w-0 flex-1 font-extrabold">{t("{count} laporan chat menunggu dicek", { count: waiting })}</span>
          <ArrowRight aria-hidden="true" className="h-5 w-5 flex-none" strokeWidth={3} />
        </Link>
      ) : null}
      <dl className="grid flex-none grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label={t("Kunjungan")} value={sumOf(data.days, SERIES.visitors)} spark={trackedDays(data).map((day) => day.visitors)} color="#0E8FD0">
          <Delta now={sumOf(data.days, SERIES.visitors)} before={previous.visitors} range={range} />
        </Kpi>
        <Kpi label={t("Akun baru")} value={signups} spark={data.days.map((day) => totalOf(day, SERIES.signups))} color="#6346D9">
          <Delta now={signups} before={previous.signups} range={range} />
        </Kpi>
        <Kpi label={t("Murid aktif")} value={data.activeStudents} spark={data.days.map((day) => day.activeStudents)} color="#C2571A">
          <Delta now={data.activeStudents} before={previous.activeStudents} range={range} />
        </Kpi>
        <Kpi label={t("Ujian selesai")} value={data.exams}>
          <Delta now={data.exams} before={previous.exams} range={range} />
        </Kpi>
        <Kpi label={t("Lagi online")} value={data.onlineNow}>
          {t("5 menit terakhir")}
        </Kpi>
        <Kpi label={t("Total akun")} value={data.totalUsers}>
          {t("{count} aktif hari ini", { count: number(people.activeToday) })}
        </Kpi>
      </dl>
      <div className={cn(GRID, "lg:grid-rows-[minmax(230px,1fr)_minmax(262px,1fr)]")}>
        <ChartCard data={data} id="visitors" className="lg:col-span-6" />
        <ChartCard data={data} id="signups" compact className="lg:col-span-3" />
        <ChartCard data={data} id="active" compact className="lg:col-span-3" />
        <Card title={t("Datang dari")} className="lg:col-span-3" action={<More tab="trafik" label={t("Detail trafik")} />}>
          <Scroll label={t("Datang dari")}>
            <ShareList compact rows={data.sources.slice(0, 5)} empty={empty} />
          </Scroll>
        </Card>
        <Card title={t("Halaman ramai")} className="lg:col-span-3" action={<More tab="trafik" label={t("Detail trafik")} />}>
          <Scroll label={t("Halaman ramai")}>
            <ShareList compact rows={data.pages.slice(0, 5)} empty={empty} />
          </Scroll>
        </Card>
        <Card title={t("Baru daftar")} className="lg:col-span-3" action={<More tab="pengguna" label={t("Detail pengguna")} />}>
          <Scroll label={t("Baru daftar")}>
            <UserList compact users={data.newestUsers.slice(0, 5)} />
          </Scroll>
        </Card>
        <Card title={t("Kelas dan tamu")} className="lg:col-span-3" action={<More tab="kelas" label={t("Detail kelas")} />}>
          <Scroll label={t("Kelas dan tamu")}>
            <Facts
              rows={[
                { label: t("Kelas aktif"), value: people.classes },
                { label: t("Guru"), value: people.teachers },
                { label: t("Murid tanpa kelas"), value: people.studentsWithoutClass },
                { label: t("Tamu yang mencoba"), value: data.guests.started, note: t("{saved} menyimpan ke akun", { saved: number(data.guests.saved) }) },
              ]}
            />
          </Scroll>
        </Card>
      </div>
    </>
  );
}

const CELL = "py-2 pr-4 text-right tabular-nums last:pr-0";

function DailyTable({ data, className }: { data: AdminOverviewDTO; className?: string }) {
  const t = useT();
  return (
    <Card title={t("Angka per hari")} className={className}>
      <div tabIndex={0} role="group" aria-label={t("Angka per hari")} className="relative max-h-[420px] overflow-auto rounded lg:max-h-none lg:min-h-0 lg:flex-1 lg:[scrollbar-width:thin]">
        <table className="w-full min-w-[520px] border-collapse text-base">
          <thead className="sticky top-0 bg-white text-[15px] text-[#4A4C66]">
            <tr>
              <th scope="col" className="py-2 pr-4 text-left font-extrabold">
                {t("Hari")}
              </th>
              {[t("Pengunjung"), t("Halaman dibuka"), t("Akun baru"), t("Murid aktif")].map((head) => (
                <th key={head} scope="col" className={cn(CELL, "font-extrabold")}>
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...data.days].reverse().map((day) => {
              const tracked = data.trackedFrom !== null && day.day >= data.trackedFrom;
              return (
                <tr key={day.day} className="border-t-[1.5px] border-[#ECEDF5]">
                  <th scope="row" className="py-2 pr-4 text-left font-bold">
                    {shortDay(day.day)}
                  </th>
                  <td className={CELL}>{tracked ? number(day.visitors) : t("Belum dicatat")}</td>
                  <td className={CELL}>{tracked ? number(day.views) : t("Belum dicatat")}</td>
                  <td className={CELL}>{number(totalOf(day, SERIES.signups))}</td>
                  <td className={CELL}>{number(day.activeStudents)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Traffic({ data }: { data: AdminOverviewDTO }) {
  const t = useT();
  const empty = t("Belum ada kunjungan tercatat.");
  return (
    <div className={cn(GRID, "lg:grid-rows-[minmax(250px,1fr)_minmax(290px,1.1fr)]")}>
      <ChartCard data={data} id="visitors" className="lg:col-span-8" />
      <Card title={t("Datang dari")} note={t("Jumlah kunjungan")} className="lg:col-span-4">
        <Scroll label={t("Datang dari")}>
          <ShareList rows={data.sources} empty={empty} />
        </Scroll>
      </Card>
      <DailyTable data={data} className="lg:col-span-5" />
      <Card title={t("Halaman ramai")} note={t("Jumlah dibuka, 8 teratas")} className="lg:col-span-4">
        <Scroll label={t("Halaman ramai")}>
          <ShareList rows={data.pages} empty={empty} />
        </Scroll>
      </Card>
      <Card title={t("Perangkat")} note={t("Jumlah kunjungan")} className="lg:col-span-3">
        <Scroll label={t("Perangkat")}>
          <ShareList rows={data.devices} empty={empty} />
        </Scroll>
      </Card>
    </div>
  );
}

function Users({ data }: { data: AdminOverviewDTO }) {
  const t = useT();
  const { people } = data;
  return (
    <div className={cn(GRID, "lg:grid-rows-[minmax(260px,1fr)_minmax(270px,1fr)]")}>
      <ChartCard data={data} id="signups" className="lg:col-span-8" />
      <Card title={t("Baru daftar")} note={t("Sepuluh akun terbaru. Email disamarkan. Waktu WIB.")} className="lg:col-span-4 lg:row-span-2">
        <Scroll label={t("Baru daftar")}>
          <UserList users={data.newestUsers} />
        </Scroll>
      </Card>
      <Card title={t("Semua akun")} className="lg:col-span-3">
        <Scroll label={t("Semua akun")}>
          <Facts
            rows={[
              { label: t("Total akun"), value: data.totalUsers },
              { label: t("Murid"), value: people.students },
              { label: t("Guru"), value: people.teachers },
              { label: t("Belum pilih kelas"), value: people.studentsWithoutGrade },
            ]}
          />
        </Scroll>
      </Card>
      <Card title={t("Murid per jenjang")} className="lg:col-span-3">
        <Scroll label={t("Murid per jenjang")}>
          <ShareList rows={data.levels} empty={t("Belum ada murid.")} color="#6346D9" />
        </Scroll>
      </Card>
      <Card title={t("Coba tanpa akun")} note={t("Dalam {range} hari", { range: data.days.length })} className="lg:col-span-2">
        <Facts
          rows={[
            { label: t("Mulai mencoba"), value: data.guests.started },
            { label: t("Menyimpan ke akun"), value: data.guests.saved },
          ]}
        />
      </Card>
    </div>
  );
}

function Classes({ data }: { data: AdminOverviewDTO }) {
  const t = useT();
  const { people } = data;
  return (
    <div className="grid gap-3 lg:grid-cols-12">
      <Card title={t("Kondisi kelas")} className="lg:col-span-5">
        <Facts
          rows={[
            { label: t("Kelas aktif"), value: people.classes },
            { label: t("Belum ada muridnya"), value: people.emptyClasses },
            { label: t("Guru"), value: people.teachers },
            { label: t("Murid tanpa kelas"), value: people.studentsWithoutClass, note: percent(t, people.studentsWithoutClass, people.students) },
          ]}
        />
      </Card>
      <Card title={t("Kelas paling ramai")} note={t("Lima teratas menurut jumlah murid")} className="lg:col-span-7">
        <ClassList classes={data.largestClasses} />
      </Card>
    </div>
  );
}

const REASON_LABEL: Record<ChatReportReason, string> = { rude: msg("kasar"), unsafe: msg("bikin nggak nyaman"), spam: msg("mengganggu") };

function ChatReports({ reports, onResolved }: { reports: AdminChatReportDTO[]; onResolved: () => void }) {
  const t = useT();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  async function resolve(messageId: string, action: "delete" | "dismiss") {
    setBusyId(messageId);
    setError("");
    try {
      await api(`/admin/chat-reports/${messageId}`, { method: "POST", body: { action } });
      onResolved();
    } catch (failure) {
      setError(failureMessage(failure));
    } finally {
      setBusyId(null);
    }
  }
  return (
    <Card title={t("Laporan chat kelas")} note={t("Pesan yang dilaporkan murid dan belum ditangani. Laporan soal guru cuma kelihatan di sini.")}>
      <FormError>{error}</FormError>
      {reports.length ? (
        <ul className="-my-4 divide-y-[1.5px] divide-[#ECEDF5]">
          {reports.map((report) => (
            <li key={report.messageId} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
              <div className="min-w-0 flex-[1_1_320px]">
                <p className="break-words font-extrabold [overflow-wrap:anywhere]">{report.body}</p>
                <p className="break-words text-[15px] text-[#4A4C66]">
                  {t("{senderName}{extra}, {className}, {reportedAt}. Dilaporkan karena {list}.", { senderName: report.senderName, extra: report.senderIsTeacher ? t(" (guru)") : "", className: report.className, reportedAt: when(report.reportedAt), list: report.reasons.map((reason) => t(REASON_LABEL[reason])).join(", ") })}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 max-sm:w-full max-sm:[&>button]:flex-1">
                <button type="button" disabled={busyId !== null} onClick={() => void resolve(report.messageId, "dismiss")} className="eh-btn eh-btn-white eh-btn-sm">
                  {t("Pesannya aman")}
                </button>
                <button type="button" disabled={busyId !== null} onClick={() => void resolve(report.messageId, "delete")} className="eh-btn eh-btn-danger eh-btn-sm">
                  {t("Hapus pesan")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="font-extrabold text-[#0F5A37]">{t("Nggak ada laporan yang menunggu.")}</p>
      )}
    </Card>
  );
}

export function AdminDashboard({ isTeacher }: { isTeacher: boolean }) {
  const t = useT();
  const requested = useSearchParams().get("tab");
  const tab = TABS.find((item) => item.id === requested)?.id ?? "ringkasan";
  const [range, setRange] = useState<AdminRangeDays>(30);
  const overview = useApi<AdminOverviewDTO>(`/admin/overview?days=${range}`, { keepPrevious: true });
  const waiting = overview.data?.chatReports.length ?? 0;
  // Di HP deretan tabnya bisa digeser, jadi tab yang aktif dibawa ke layar.
  const activeTab = useRef<HTMLAnchorElement>(null);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    activeTab.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [tab]);
  /** Semua tab memakai data yang sama, jadi pindahnya langsung tanpa meminta halaman ke server. */
  function switchTab(event: React.MouseEvent) {
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="/admin"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.pushState(null, "", link.href);
    panel.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const ranged = tab !== "kelas" && tab !== "laporan";
  return (
    <div onClickCapture={switchTab} className="md:flex">
      <aside className="sticky top-0 hidden h-dvh w-[232px] flex-none flex-col border-r-[1.5px] border-[#DADBEA] bg-white pt-5 md:flex print:!hidden">
        <Link href="/admin" aria-label={t("Superadmin EduHub")} className="mb-5 ml-4 flex-none self-start rounded-xl px-3">
          <Logo size={34} />
        </Link>
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-4 pb-4 [scrollbar-width:none]">
          <nav aria-label={t("Bagian dashboard")} className="flex flex-col gap-1">
            {TABS.map((item) => (
              <SideLink key={item.id} href={hrefOf(item.id)} label={item.label} icon={item.icon} active={item.id === tab} badge={item.id === "laporan" ? waiting : 0} />
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-1 border-t-[1.5px] border-[#ECEDF5] pt-3">
            {isTeacher ? <SideLink href="/teacher" label={msg("Studio guru")} icon={School} /> : null}
            <SideLink href="/learn" label={msg("Belajar")} icon={Compass} />
            <button type="button" onClick={() => void signOut({ callbackUrl: "/" })} className="flex min-h-[52px] cursor-pointer items-center gap-3.5 rounded-2xl border-[2.5px] border-transparent px-4 font-extrabold text-[#4A4C66] hover:bg-[#F4F4FA] short:min-h-11">
              <LogOut aria-hidden="true" className="h-[26px] w-[26px] flex-none" strokeWidth={2.6} />
              {t("Keluar")}
            </button>
          </div>
        </div>
      </aside>
      {/* Di laptop panelnya setinggi layar, jadi semuanya kelihatan sekaligus. */}
      <main ref={panel} className="flex min-w-0 flex-1 flex-col gap-3 bg-[#F7F7FC] px-5 pb-8 max-md:min-h-[calc(100dvh-var(--bars,0px))] md:min-h-dvh md:px-6 md:pb-5 md:pt-4 lg:h-dvh lg:overflow-y-auto">
        <nav aria-label={t("Bagian dashboard")} className="-mx-5 flex flex-none gap-1 overflow-x-auto bg-white px-5 shadow-[inset_0_-2px_#DADBEA] [scrollbar-width:none] md:hidden">
          {TABS.map((item) => (
            <Link
              key={item.id}
              ref={item.id === tab ? activeTab : undefined}
              href={hrefOf(item.id)}
              aria-current={item.id === tab ? "page" : undefined}
              className={cn("flex min-h-[50px] flex-none items-center gap-2 border-b-4 px-3 pt-1 font-extrabold", item.id === tab ? "border-[#6346D9] text-[#4830A9]" : "border-transparent text-[#4A4C66]")}
            >
              {t(item.label)}
              {item.id === "laporan" && waiting ? <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#B52E47] px-1.5 text-sm font-black text-white">{waiting}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="flex flex-none items-center justify-between gap-4">
          <h1 className="eh-title text-[28px] max-md:sr-only">{t(TABS.find((item) => item.id === tab)!.label)}</h1>
          <div className="flex items-center gap-3 max-md:w-full max-md:justify-end">
            <p role="status" className="text-[15px] text-[#4A4C66] max-lg:sr-only">
              {overview.data ? t("Diperbarui {time} WIB", { time: when(overview.data.generatedAt, { hour: "2-digit", minute: "2-digit" }) }) : ""}
            </p>
            {ranged ? (
              <Segmented
                label={t("Rentang waktu")}
                value={range}
                onChange={setRange}
                options={([7, 30, 90] as const).map((value) => ({ value, label: t("{value} hari", { value }) }))}
                className="!rounded-[14px] !bg-[#E9EAF3] !p-0.5 max-md:!w-auto max-md:flex-1 [&>button]:!min-h-11 [&>button]:!px-4 [&>button]:!text-[15px] max-md:[&>button]:!px-1.5"
              />
            ) : null}
            <button type="button" onClick={overview.reload} aria-label={t("Segarkan")} title={t("Segarkan")} className="grid h-12 w-12 flex-none cursor-pointer place-items-center rounded-[14px] border-[1.5px] border-[#DADBEA] bg-white text-[#4830A9] hover:border-[#6346D9]">
              <RefreshCw aria-hidden="true" className="h-5 w-5" strokeWidth={2.8} />
            </button>
          </div>
        </div>
        <Loaded state={overview} loading={t("Lagi dihitung")} skeleton={<StatsSkeleton />}>
          {(data) =>
            tab === "trafik" ? (
              <Traffic data={data} />
            ) : tab === "pengguna" ? (
              <Users data={data} />
            ) : tab === "kelas" ? (
              <Classes data={data} />
            ) : tab === "laporan" ? (
              <ChatReports reports={data.chatReports} onResolved={overview.reload} />
            ) : (
              <Summary data={data} />
            )
          }
        </Loaded>
      </main>
    </div>
  );
}
