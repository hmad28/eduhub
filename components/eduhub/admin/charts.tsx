"use client";

import { useState } from "react";
import type { AdminCountDTO, AdminDayDTO } from "@/types/eduhub";
import { useT } from "@/components/i18n/LocaleProvider";
import { localeTag } from "@/lib/i18n/dates";
import { msg } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";

export const number = (value: number) => value.toLocaleString(localeTag());
export const shortDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString(localeTag(), { day: "numeric", month: "short", timeZone: "UTC" });
const longDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString(localeTag(), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

type SeriesKey = "visitors" | "signupsEmail" | "signupsGoogle" | "activeStudents";
export interface Series {
  key: SeriesKey;
  color: string;
  label: string;
}

// Urutan dari atas ke bawah tumpukan.
export const SERIES = {
  visitors: [{ key: "visitors", color: "#0E8FD0", label: msg("Pengunjung") }],
  signups: [
    { key: "signupsEmail", color: "#5B2BE0", label: msg("Email") },
    { key: "signupsGoogle", color: "#1BA362", label: msg("Google") },
  ],
  active: [{ key: "activeStudents", color: "#C2571A", label: msg("Murid aktif") }],
} satisfies Record<string, Series[]>;

export const totalOf = (day: AdminDayDTO, series: Series[]) => series.reduce((sum, item) => sum + day[item.key], 0);

/** Skala bulat dengan empat garis bantu. */
function stepFor(max: number): number {
  for (let power = 1; ; power *= 10) {
    const step = [1, 2, 5].map((base) => base * power).find((value) => value * 4 >= max);
    if (step) return step;
  }
}

/** Titik label sumbu bawah: selalu memuat hari pertama dan hari ini. */
function ticksFor(count: number): number[] {
  const parts = count <= 7 ? count - 1 : 4;
  return Array.from({ length: parts + 1 }, (_, index) => Math.round((index * (count - 1)) / parts));
}

export function DailyChart({ title, days, series, trackedFrom, compact }: { title: string; /** Kartu sempit: label harinya lebih jarang. */ compact?: boolean; days: AdminDayDTO[]; series: Series[]; /** Hari sebelum ini belum dicatat, jadi bukan nol. */ trackedFrom?: string | null }) {
  const t = useT();
  const [active, setActive] = useState<number | null>(null);
  const step = stepFor(Math.max(...days.map((day) => totalOf(day, series))));
  const top = step * 4;
  const shown = active === null ? null : days[active];
  const missing = trackedFrom === undefined ? 0 : days.filter((day) => trackedFrom === null || day.day < trackedFrom).length;
  const at = active === null ? 0 : ((active + 0.5) / days.length) * 100;

  function onKeyDown(event: React.KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (move === undefined) return;
    event.preventDefault();
    setActive((index) => Math.min(days.length - 1, Math.max(0, (index ?? days.length) + move)));
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {series.length > 1 ? (
        <ul className="mb-3 flex flex-wrap gap-x-5 text-[15px] text-[#4B3F6B]">
          {[...series].reverse().map((item) => (
            <li key={item.key} className="flex items-center gap-2">
              <span aria-hidden="true" className="h-3 w-3 rounded-[4px]" style={{ background: item.color }} />
              {t(item.label)}
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex h-[210px] gap-2.5 lg:h-auto lg:min-h-[120px] lg:flex-1">
        <div aria-hidden="true" className="relative h-full w-max min-w-5 flex-none text-right text-sm tabular-nums text-[#5B4A80]">
          <span className="invisible">{number(top)}</span>
          {[0, 1, 2, 3, 4].map((line) => (
            <span key={line} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${line * 25}%` }}>
              {number(line * step)}
            </span>
          ))}
        </div>
        <div
          role="group"
          aria-label={t("Grafik {title}. Pakai panah kiri dan kanan untuk pindah hari.", { title: title.toLowerCase() })}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
          className="relative h-full min-w-0 flex-1 rounded"
        >
          {[0, 1, 2, 3, 4].map((line) => (
            <div key={line} aria-hidden="true" className={cn("absolute inset-x-0 border-t", line ? "border-[#EFE8D6]" : "border-[#8B7BAE]")} style={{ bottom: `${line * 25}%` }} />
          ))}
          {missing ? (
            <div className="absolute inset-y-0 left-0 grid place-items-center overflow-hidden rounded bg-[#F4F4FA] px-2 text-center text-sm text-[#5B4A80]" style={{ width: `${(missing / days.length) * 100}%` }}>
              {missing / days.length > 0.3 ? t("Belum dicatat") : <span className="sr-only">{t("Belum dicatat")}</span>}
            </div>
          ) : null}
          <div aria-hidden="true" className="absolute inset-0 flex">
            {days.map((day, index) => (
              <div
                key={day.day}
                onPointerEnter={() => setActive(index)}
                onPointerDown={() => setActive(index)}
                className={cn("flex h-full min-w-0 flex-1 flex-col justify-end rounded-t", index === active && index >= missing && "bg-[#EFE8FF]")}
              >
                {series
                  .filter((item) => day[item.key] > 0)
                  .map((item, position) => (
                    <span
                      key={item.key}
                      className={cn("mx-auto block w-full max-w-[34px]", position === 0 ? "rounded-t-[4px]" : "mt-0.5")}
                      style={{ height: `${(day[item.key] / top) * 100}%`, background: item.color, borderInline: `solid transparent`, borderInlineWidth: days.length > 60 ? 0.5 : days.length > 10 ? 1.5 : 0, backgroundClip: "padding-box" }}
                    />
                  ))}
              </div>
            ))}
          </div>
          <div aria-live="polite">
            {shown ? (
              <div
                className="pointer-events-none absolute -top-2 z-10 w-max max-w-[220px] rounded-xl bg-[#24143F] px-3.5 py-2.5 text-[15px] text-white"
                style={{ left: `${at}%`, translate: `${at < 25 ? 0 : at > 75 ? -100 : -50}% 0` }}
              >
                <p className="text-[#D9DAE8]">{longDay(shown.day)}</p>
                {active !== null && active < missing ? (
                  <p>{t("Belum dicatat")}</p>
                ) : (
                  [...series].reverse().map((item) => (
                    <p key={item.key} className="flex justify-between gap-4">
                      <span>{t(item.label)}</span>
                      <span className="font-black tabular-nums">{number(shown[item.key])}</span>
                    </p>
                  ))
                )}
              </div>
            ) : null}
          </div>
          <div aria-hidden="true" className="absolute inset-x-0 top-full h-6 pt-2 text-sm text-[#5B4A80]">
            {ticksFor(days.length).map((index, order, all) => (
              <span
                key={index}
                className={cn("absolute whitespace-nowrap leading-none", order % 2 === 1 && (compact ? "hidden" : "max-sm:hidden"))}
                style={{ left: `${((index + 0.5) / days.length) * 100}%`, translate: order === 0 && days.length > 7 ? "-6px 0" : order === all.length - 1 ? "-70% 0" : "-50% 0" }}
              >
                {shortDay(days[index].day)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="h-6 flex-none" />
    </div>
  );
}

/** Bentuk naik turunnya saja; angka pastinya ada di kartu dan di tabel. */
export function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2 || !values.some(Boolean)) return <div aria-hidden="true" className="h-9" />;
  const max = Math.max(...values);
  const points = values.map((value, index) => `${((index / (values.length - 1)) * 100).toFixed(2)},${(33 - (value / max) * 30).toFixed(2)}`);
  return (
    <svg aria-hidden="true" viewBox="0 0 100 36" preserveAspectRatio="none" className="block h-9 w-full overflow-visible">
      <path d={`M0,35L${points.join("L")}L100,35Z`} fill={color} opacity=".12" />
      <path d={`M${points.join("L")}`} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function ShareList({ rows, empty, compact, color = "#0E8FD0" }: { compact?: boolean; rows: AdminCountDTO[]; empty: string; color?: string }) {
  const t = useT();
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (!total) return <p className="text-[#4B3F6B]">{empty}</p>;
  return (
    <ul className={cn("flex flex-col", compact ? "gap-1" : "gap-2.5")}>
      {rows.map((row) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate font-bold">{t(row.label)}</span>
            <span className="flex-none tabular-nums">
              <span className="font-black">{number(row.count)}</span>
              <span className="ml-2 inline-block w-10 text-right text-[15px] text-[#5B4A80]">{Math.round((row.count / total) * 100)}%</span>
            </span>
          </div>
          <div aria-hidden="true" className={cn("h-1.5 overflow-hidden rounded-full bg-[#EFE8D6]", !compact && "mt-1")}>
            <div className="h-full rounded-full" style={{ width: `${(row.count / rows[0].count) * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
