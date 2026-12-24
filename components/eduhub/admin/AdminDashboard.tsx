"use client";

import { useState } from "react";
import type { AdminChatReportDTO, AdminCountDTO, AdminDayDTO, AdminOverviewDTO, AdminPeopleDTO, AdminRangeDays, ChatReportReason } from "@/types/eduhub";
import { cn } from "@/lib/utils";
import { api, failureMessage, useApi } from "../api";
import { FormError, Loaded, Segmented } from "../ui";

const COLOR = { visitors: "#0E8FD0", google: "#1BA362", email: "#6346D9" } as const;
const number = (value: number) => value.toLocaleString("id-ID");
const shortDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });

interface Series {
  key: "visitors" | "signupsEmail" | "signupsGoogle";
  color: string;
  label: string;
}

const VISITORS: Series[] = [{ key: "visitors", color: COLOR.visitors, label: "Pengunjung" }];
// Urutan dari atas ke bawah tumpukan.
const SIGNUPS: Series[] = [
  { key: "signupsEmail", color: COLOR.email, label: "Email" },
  { key: "signupsGoogle", color: COLOR.google, label: "Google" },
];

/** Skala bulat dengan empat garis bantu. */
function stepFor(max: number): number {
  for (let power = 1; ; power *= 10) {
    const step = [1, 2, 5].map((base) => base * power).find((value) => value * 4 >= max);
    if (step) return step;
  }
}

function DailyChart({
  title,
  days,
  series,
  summary,
  describe,
}: {
  title: string;
  days: AdminDayDTO[];
  series: Series[];
  summary: string;
  describe: (day: AdminDayDTO) => string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const totalOf = (day: AdminDayDTO) => series.reduce((sum, item) => sum + day[item.key], 0);
  const step = stepFor(Math.max(...days.map(totalOf)));
  const top = step * 4;
  const shown = active === null ? null : days[active];

  function onKeyDown(event: React.KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (move === undefined) return;
    event.preventDefault();
    setActive((index) => Math.min(days.length - 1, Math.max(0, (index ?? days.length) + move)));
  }

  return (
    <section className="min-w-0 rounded-[26px] border-[2.5px] border-[#DADBEA] p-5 sm:px-6">
      <h2 className="eh-title text-[25px]">{title}</h2>
      <p aria-live="polite" className="text-base text-[#4A4C66]">
        {shown ? `${shortDay(shown.day)}: ${describe(shown)}` : summary}
      </p>
      {series.length > 1 ? (
        <ul className="mt-2 flex flex-wrap gap-x-5 text-base">
          {[...series].reverse().map((item) => (
            <li key={item.key} className="flex items-center gap-2">
              <span aria-hidden="true" className="h-3.5 w-3.5 rounded" style={{ background: item.color }} />
              {item.label}
            </li>
          ))}
        </ul>
      ) : null}
      <div
        role="group"
        aria-label={`Grafik ${title.toLowerCase()}. Pakai panah kiri dan kanan untuk pindah hari.`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerLeave={() => setActive(null)}
        className="relative mt-7 h-[210px] rounded-md"
      >
        {[0, 1, 2, 3, 4].map((line) => (
          <div
            key={line}
            aria-hidden="true"
            className={cn("absolute inset-x-0 border-t-[1.5px]", line ? "border-[#ECEDF5]" : "border-[#A9ABC4]")}
            style={{ bottom: `${line * 25}%` }}
          >
            {line ? <span className="absolute -top-[22px] left-0 text-sm text-[#5A5D75]">{number(line * step)}</span> : null}
          </div>
        ))}
        <div aria-hidden="true" className="absolute inset-y-0 left-9 right-0 flex">
          {days.map((day, index) => (
            <div
              key={day.day}
              onPointerEnter={() => setActive(index)}
              onPointerDown={() => setActive(index)}
              className={cn("flex h-full min-w-0 flex-1 flex-col justify-end", index === active && "bg-[#F1F1F8]")}
            >
              {series
                .filter((item) => day[item.key] > 0)
                .map((item, position) => (
                  <span
                    key={item.key}
                    className={cn("block", position === 0 && "rounded-t", position > 0 && "mt-0.5")}
                    style={{ height: `${(day[item.key] / top) * 100}%`, background: item.color, marginInline: days.length > 60 ? 0.5 : "14%" }}
                  />
                ))}
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="flex justify-between pl-9 pt-2 text-[15px] text-[#4A4C66]">
        {[0, Math.floor(days.length / 2), days.length - 1].map((index) => (
          <span key={index}>{shortDay(days[index].day)}</span>
        ))}
      </div>
    </section>
  );
}

function Ranking({ title, note, rows, empty = "Belum ada kunjungan tercatat." }: { title: string; note: string; rows: AdminCountDTO[]; empty?: string }) {
  const max = Math.max(...rows.map((row) => row.count), 1);
  return (
    <section className="min-w-0 rounded-[26px] border-[2.5px] border-[#DADBEA] p-5 sm:px-6">
      <h2 className="eh-title text-[25px]">{title}</h2>
      <p className="text-base text-[#4A4C66]">{note}</p>
      {rows.length ? (
        <ul className="mt-4 flex flex-col gap-3.5">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex justify-between gap-3 font-extrabold">
                <span className="min-w-0 break-words">{row.label}</span>
                <span>{number(row.count)}</span>
              </div>
              <div aria-hidden="true" className="mt-1 h-2.5 min-w-1 rounded-r" style={{ width: `${(row.count / max) * 100}%`, background: COLOR.visitors }} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-[#4A4C66]">{empty}</p>
      )}
    </section>
  );
}

function Tile({ label, value, note, className }: { label: string; value: number; note: string; className: string }) {
  return (
    <div className={cn("min-w-0 flex-[1_1_150px] rounded-3xl px-[18px] pb-[18px] pt-4", className)}>
      <div className="font-extrabold">{label}</div>
      <div className="eh-title text-[44px]">{number(value)}</div>
      <div className="text-base">{note}</div>
    </div>
  );
}

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}% dari semua murid` : "Belum ada murid");

function People({ people, levels, largestClasses }: Pick<AdminOverviewDTO, "people" | "levels" | "largestClasses">) {
  const rows: { label: string; value: (data: AdminPeopleDTO) => number; note: string }[] = [
    { label: "Guru", value: (data) => data.teachers, note: "Akun dengan akses studio" },
    { label: "Kelas", value: (data) => data.classes, note: people.emptyClasses ? `${number(people.emptyClasses)} belum ada muridnya` : "Semuanya ada murid" },
    { label: "Murid", value: (data) => data.students, note: "Di luar guru dan superadmin" },
    { label: "Murid tanpa kelas", value: (data) => data.studentsWithoutClass, note: percent(people.studentsWithoutClass, people.students) },
    { label: "Murid aktif 7 hari", value: (data) => data.activeWeek, note: percent(people.activeWeek, people.students) },
    { label: "Murid aktif hari ini", value: (data) => data.activeToday, note: "Belajar atau ujian" },
    { label: "Belum pilih tingkat", value: (data) => data.studentsWithoutGrade, note: percent(people.studentsWithoutGrade, people.students) },
    { label: "Ujian 7 hari", value: (data) => data.examsWeek, note: "Selesai dikerjakan di UjianKu" },
  ];
  return (
    <section aria-labelledby="orang" className="flex flex-col gap-5">
      <div>
        <h2 id="orang" className="eh-title text-[32px]">Guru, kelas, dan murid</h2>
        <p className="text-[#4A4C66]">Murid dihitung aktif kalau menyelesaikan aktivitas belajar atau ujian.</p>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 rounded-[26px] bg-[#F4F1FF] px-5 py-6 sm:px-7 lg:grid-cols-4">
        {rows.map((row) => (
          <div key={row.label} className="min-w-0">
            <dt className="font-extrabold">{row.label}</dt>
            <dd>
              <span className="eh-title block text-[40px] text-[#4830A9]">{number(row.value(people))}</span>
              <span className="block text-base text-[#4A4C66]">{row.note}</span>
            </dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-5 lg:grid-cols-2">
        <Ranking title="Murid per jenjang" note="Jumlah akun murid" rows={levels} empty="Belum ada murid." />
        <Ranking
          title="Kelas paling ramai"
          note="Jumlah murid yang masih bergabung"
          rows={largestClasses.map((item) => ({ label: `${item.name}, ${item.teacherName}`, count: item.studentCount }))}
          empty="Belum ada kelas."
        />
      </div>
    </section>
  );
}

const REASON_LABEL: Record<ChatReportReason, string> = { rude: "kasar", unsafe: "bikin nggak nyaman", spam: "mengganggu" };

function ChatReports({ reports, onResolved }: { reports: AdminChatReportDTO[]; onResolved: () => void }) {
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
    <section className="min-w-0 rounded-[26px] border-[2.5px] border-[#DADBEA] p-5 sm:px-6">
      <h2 className="eh-title text-[25px]">Laporan chat kelas</h2>
      <p className="text-base text-[#4A4C66]">Pesan yang dilaporkan murid dan belum ditangani. Laporan soal guru cuma kelihatan di sini.</p>
      <FormError>{error}</FormError>
      {reports.length ? (
        <ul className="mt-3">
          {reports.map((report) => (
            <li key={report.messageId} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t-2 border-[#ECEDF5] py-3.5">
              <div className="min-w-0 flex-[1_1_320px]">
                <p className="break-words font-extrabold [overflow-wrap:anywhere]">{report.body}</p>
                <p className="break-words text-base text-[#4A4C66]">
                  {report.senderName}
                  {report.senderIsTeacher ? " (guru)" : ""}, {report.className}, {when(report.reportedAt)}. Dilaporkan karena{" "}
                  {report.reasons.map((reason) => REASON_LABEL[reason]).join(", ")}.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={busyId !== null} onClick={() => void resolve(report.messageId, "dismiss")} className="eh-btn eh-btn-white eh-btn-sm">
                  Pesannya aman
                </button>
                <button type="button" disabled={busyId !== null} onClick={() => void resolve(report.messageId, "delete")} className="eh-btn eh-btn-danger eh-btn-sm">
                  Hapus pesan
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 font-extrabold text-[#0F5A37]">Nggak ada laporan yang menunggu.</p>
      )}
    </section>
  );
}

const signupsOf = (day: AdminDayDTO | undefined) => (day ? day.signupsGoogle + day.signupsEmail : 0);
const when = (iso: string) =>
  new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

function Overview({ data, rangeControl, onChanged }: { data: AdminOverviewDTO; rangeControl: React.ReactNode; onChanged: () => void }) {
  const range = data.days.length;
  const today = data.days.at(-1);
  const yesterday = data.days.at(-2);
  const average = Math.round(data.days.reduce((sum, day) => sum + day.visitors, 0) / data.days.length);
  const signups = data.days.reduce((sum, day) => sum + signupsOf(day), 0);
  return (
    <>
      <div className="flex flex-wrap gap-4">
        <Tile label="Lagi online" value={data.onlineNow} note="Aktif 5 menit terakhir" className="bg-[#E5F8EB] text-[#0F5A37]" />
        <Tile label="Pengunjung hari ini" value={today?.visitors ?? 0} note={`Kemarin ${number(yesterday?.visitors ?? 0)}`} className="bg-[#DDF1FF] text-[#0B4F78]" />
        <Tile label="Pengguna baru hari ini" value={signupsOf(today)} note={`Kemarin ${number(signupsOf(yesterday))}`} className="bg-[#EEE9FF] text-[#4830A9]" />
        <Tile label="Total pengguna" value={data.totalUsers} note="Semua akun" className="bg-[#FFF1D8] text-[#6E3F05]" />
      </div>
      <People people={data.people} levels={data.levels} largestClasses={data.largestClasses} />
      <ChatReports reports={data.chatReports} onResolved={onChanged} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <div>
          <h2 className="eh-title text-[32px]">Kunjungan dan pendaftaran</h2>
          <p className="text-[#4A4C66]">Pengunjung dihitung sekali per hari, tanpa cookie.</p>
        </div>
        {rangeControl}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <DailyChart
          key={`visitors-${range}`}
          title="Pengunjung per hari"
          days={data.days}
          series={VISITORS}
          summary={`Rata-rata ${number(average)} per hari, ${range} hari terakhir`}
          describe={(day) => `${number(day.visitors)} pengunjung, ${number(day.views)} halaman dibuka`}
        />
        <DailyChart
          key={`signups-${range}`}
          title="Pengguna baru per hari"
          days={data.days}
          series={SIGNUPS}
          summary={`${number(signups)} akun baru dalam ${range} hari`}
          describe={(day) => `${number(day.signupsGoogle)} lewat Google, ${number(day.signupsEmail)} lewat email`}
        />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Ranking title="Halaman ramai" note="Jumlah dibuka" rows={data.pages} />
        <Ranking title="Datang dari" note="Jumlah kunjungan" rows={data.sources} />
        <Ranking title="Perangkat" note="Jumlah kunjungan" rows={data.devices} />
      </div>
      <section className="min-w-0 rounded-[26px] border-[2.5px] border-[#DADBEA] p-5 sm:px-6">
        <h2 className="eh-title text-[25px]">Baru daftar</h2>
        <p className="text-base text-[#4A4C66]">Sepuluh akun terbaru. Email disamarkan.</p>
        <div tabIndex={0} role="group" aria-label="Tabel akun terbaru" className="relative mt-2 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-base">
            <thead>
              <tr className="text-left text-[#4A4C66]">
                {["Nama", "Email", "Lewat", "Kelas", "Waktu (WIB)"].map((head) => (
                  <th key={head} scope="col" className="py-2 pr-3 font-extrabold">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.newestUsers.map((user) => (
                <tr key={user.id} className="border-t-2 border-[#ECEDF5] text-[#4A4C66]">
                  <th scope="row" className="max-w-[220px] truncate py-3 pr-3 text-left font-black text-[#24243A]">
                    {user.name}
                  </th>
                  <td className="py-3 pr-3">{user.maskedEmail}</td>
                  <td className="py-3 pr-3">{user.method === "google" ? "Google" : "Email"}</td>
                  <td className="py-3 pr-3">{user.grade ? `Kelas ${user.grade} ${user.educationLevel}` : "Belum pilih"}</td>
                  <td className="whitespace-nowrap py-3">{when(user.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <details className="rounded-[26px] border-[2.5px] border-[#DADBEA] px-5 py-3 sm:px-6">
        <summary className="min-h-11 cursor-pointer content-center font-black">Angka per hari</summary>
        <div className="relative overflow-x-auto pb-2">
          <table className="w-full min-w-[560px] border-collapse text-base">
            <thead>
              <tr className="text-left text-[#4A4C66]">
                {["Hari", "Pengunjung", "Halaman dibuka", "Daftar Google", "Daftar email"].map((head) => (
                  <th key={head} scope="col" className="py-2 pr-3 font-extrabold">
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...data.days].reverse().map((day) => (
                <tr key={day.day} className="border-t-2 border-[#ECEDF5]">
                  <th scope="row" className="py-2 pr-3 text-left font-extrabold">
                    {shortDay(day.day)}
                  </th>
                  <td>{number(day.visitors)}</td>
                  <td>{number(day.views)}</td>
                  <td>{number(day.signupsGoogle)}</td>
                  <td>{number(day.signupsEmail)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

export function AdminDashboard() {
  const [range, setRange] = useState<AdminRangeDays>(30);
  const overview = useApi<AdminOverviewDTO>(`/admin/overview?days=${range}`, { keepPrevious: true });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3.5">
        <div>
          <h1 className="eh-title text-[clamp(32px,4.2vw,46px)]">Kondisi EduHub</h1>
          <p className="text-[#4A4C66]">Hari dihitung menurut WIB.</p>
        </div>
        <button type="button" onClick={overview.reload} className="eh-btn eh-btn-white eh-btn-sm">
          Segarkan
        </button>
      </div>
      <Loaded state={overview} loading="Lagi dihitung">
        {(data) => (
          <Overview
            data={data}
            onChanged={overview.reload}
            rangeControl={
              <Segmented
                label="Rentang waktu"
                value={range}
                onChange={setRange}
                options={([7, 30, 90] as const).map((value) => ({ value, label: `${value} hari` }))}
              />
            }
          />
        )}
      </Loaded>
    </>
  );
}
