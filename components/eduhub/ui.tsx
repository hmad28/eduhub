"use client";

import Image from "next/image";
import { CircleAlert } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Cut, heightFor } from "@/components/kertas/parts";
import { SUBJECT_ART, type SpriteName } from "@/components/kertas/sprites";
import { useT } from "@/components/i18n/LocaleProvider";

/** Ilustrasi SVG dari public/eduhub. Lebarnya mengikuti wadah. */
export function Art({ src, alt = "", className, priority, style }: { src: string; alt?: string; className?: string; priority?: boolean; style?: CSSProperties & Record<`--${string}`, string> }) {
  return (
    <Image
      src={`/eduhub/${src}.svg`}
      alt={alt}
      width={400}
      height={270}
      unoptimized
      priority={priority}
      style={style}
      aria-hidden={alt ? undefined : true}
      className={cn("block h-auto w-full select-none", className)}
    />
  );
}

/** Guntingan rubah untuk tiap suasana. */
const POSES = {
  idle: "r_lompat",
  thinking: "r_teropong",
  encourage: "r_ajar",
  celebrate: "r_joget",
  walk: "r_jalan",
  read: "r_baca",
  jump: "r_lompat",
  explore: "r_teropong",
  teach: "r_ajar",
  dance: "r_joget",
  look: "r_teropong",
  write: "r_tulis",
  resting: "r_baca",
} as const satisfies Record<string, SpriteName>;

export type FoxMood = keyof typeof POSES;

/** Rubah guntingan kertas. Lebarnya mengikuti wadah. */
export function Fox({ mood = "idle", className }: { mood?: FoxMood; className?: string }) {
  return <Cut name={POSES[mood]} width="100%" className={className} />;
}

export function Cloud({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 70" className={cn("eh-drift pointer-events-none absolute", className)} style={{ animationDelay: `-${delay}s` }}>
      <path d="M22 62a20 20 0 0 1 2-40 30 30 0 0 1 56-6 24 24 0 0 1 40 14 17 17 0 0 1 8 32z" fill="#fff" opacity=".85" />
    </svg>
  );
}

export function SubjectIcon({ id, size = 36 }: { id: string; size?: number }) {
  return (
    <span aria-hidden="true" className="grid flex-none place-items-center" style={{ width: size, height: size }}>
      <Cut name={SUBJECT_ART[id] ?? "buku"} width={["pohon1", "rumah", "merahputih", "candi2", "labu"].includes(SUBJECT_ART[id]) ? size * 0.74 : size} />
    </span>
  );
}

/** Jumlah pesan chat yang belum dibaca. */
export function UnreadBadge({ count }: { count: number }) {
  const t = useT();
  if (count === 0) return null;
  return (
    <span className="flex-none rounded-full bg-[#FFD23F] px-3 py-0.5 text-base font-black text-[#24143F]">
      {count > 99 ? "99+" : count} <span className="max-sm:sr-only">{t("baru")}</span>
    </span>
  );
}

export function Meter({ value, max, label, className, tone = "#3CCB82", track = "#E7E8F2" }: { value: number; max: number; label: string; className?: string; tone?: string; track?: string }) {
  const percent = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className={cn("h-4 overflow-hidden rounded-full", className)} style={{ background: track }}>
      <div className="eh-fill h-full rounded-full transition-[width] duration-700" style={{ width: `${percent}%`, background: tone }} />
    </div>
  );
}

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("eh-seg", className)}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SwitchRow({ art, label, description, checked, disabled, onToggle }: { art: SpriteName; label: string; description: string; checked: boolean; disabled?: boolean; onToggle: () => void }) {
  return (
    <SettingRow art={art} label={label} description={description}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={onToggle}
        className={cn("relative h-11 w-[78px] flex-none cursor-pointer rounded-full transition-colors disabled:cursor-wait disabled:opacity-60", checked ? "bg-[#167A4B]" : "bg-[#6B5A94]")}
      >
        <span className={cn("absolute left-[5px] top-[5px] h-[34px] w-[34px] rounded-full bg-white shadow-[0_2px_4px_rgb(20_8_60/.4)] transition-[translate]", checked && "translate-x-[34px]")} />
      </button>
    </SettingRow>
  );
}

/** Satu baris setelan: gambar kecil, nama, keterangan, dan pengaturnya di kanan. */
export function SettingRow({ art, photo, label, description, children }: { art: SpriteName; /** Menggantikan gambarnya, misalnya foto profil. */ photo?: ReactNode; label: string; description?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-t-[3px] border-[#EFE8D6] py-3.5">
      <div className="flex min-w-0 flex-[1_1_190px] items-center gap-4">
        <span className="grid h-[50px] w-[50px] flex-none place-items-center">
          {photo ?? <Cut name={art} width={heightFor(art, 1) > 1.2 ? 36 : 46} />}
        </span>
        <div className="min-w-0">
          <div className="text-lg font-black">{label}</div>
          {description ? <div className="break-words text-base leading-snug">{description}</div> : null}
        </div>
      </div>
      {children}
    </div>
  );
}

/** Keadaan kosong, gagal, dan memuat memakai bentuk yang sama supaya terasa satu suara. */
export function StateMessage({
  mood = "thinking",
  title,
  children,
  action,
  role,
  className,
}: {
  mood?: FoxMood;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  role?: "status" | "alert";
  className?: string;
}) {
  return (
    <div role={role} className={cn("mx-auto flex max-w-md flex-col items-center gap-2.5 px-2 py-6 text-center", className)}>
      <div className="w-[150px]">
        <Fox mood={mood} />
      </div>
      <h2 className="eh-title text-[30px]">{title}</h2>
      {children ? <div className="text-[#4B3F6B]">{children}</div> : null}
      {action ? <div className="mt-2 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

/** Kotak abu-abu berdenyut di tempat isi yang belum sampai. */
export function Sk({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={cn("eh-sk block rounded-lg", className)} style={style} />;
}

/** Bentuk isi yang sedang diambil. Pembaca layar cukup mendengar satu kalimat. */
export function Waiting({ label, className, children }: { label?: string; className?: string; children: ReactNode }) {
  const t = useT();
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label ?? t("Sebentar, ya")}</span>
      {children}
    </div>
  );
}

const rowSkeleton = [0, 1, 2].map((row) => <Sk key={row} className="h-[72px] rounded-3xl" />);

export function Loaded<T>({ state, loading, skeleton, children }: { state: { data: T | null; error: string | null; reload: () => void }; loading?: string; skeleton?: ReactNode; children: (data: T) => ReactNode }) {
  const t = useT();
  if (state.data !== null) return <>{children(state.data)}</>;
  if (state.error !== null) {
    return (
      <StateMessage
        role="alert"
        title={t("Belum berhasil dibuka")}
        action={
          <button type="button" className="eh-btn eh-btn-primary" onClick={state.reload}>
            {t("Coba lagi")}
          </button>
        }
      >
        {state.error}
      </StateMessage>
    );
  }
  return <Waiting label={loading}>{skeleton ?? <div className="flex flex-col gap-4">{rowSkeleton}</div>}</Waiting>;
}

/** Kesalahan yang menghentikan langkah, misalnya gagal masuk. Untuk isian yang salah, pakai FormError. */
export function AlertBanner({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div role="alert" className="eh-pop flex items-start gap-3 rounded-2xl border-[2.5px] border-[#B52E47] bg-[#FFE8EC] px-4 py-3.5 text-[#7A1730]">
      <CircleAlert aria-hidden="true" className="mt-0.5 h-6 w-6 flex-none text-[#B52E47]" strokeWidth={2.6} />
      <div className="min-w-0">
        {title ? <p className="text-lg font-black leading-snug">{title}</p> : null}
        <p className="leading-snug">{children}</p>
      </div>
    </div>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  const t = useT();
  return children ? (
    <p role="alert" className="font-extrabold text-[#96203A]">
      {typeof children === "string" ? t(children) : children}
    </p>
  ) : null;
}
