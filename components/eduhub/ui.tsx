"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties, type ReactNode, type MouseEvent } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotionPref } from "@/hooks/eduhub/useReducedMotionPref";
import { FoxIdle } from "./FoxIdle";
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

// Kotak gambar tiap gerakan [x, y, lebar, tinggi] pada satu bidang yang sama, supaya ukuran rubahnya tetap saat berganti.
const POSES = {
  idle: [7, 6, 143, 177],
  thinking: [7, 1, 151, 182],
  encourage: [7, 6, 151, 177],
  celebrate: [4, 0, 152, 184],
  walk: [-4, -20, 168, 204],
  read: [-4, -20, 168, 204],
  jump: [-4, -20, 168, 204],
  explore: [-4, -20, 168, 204],
  teach: [-4, -20, 168, 204],
  dance: [-4, -20, 168, 204],
  look: [-4, -20, 168, 204],
  write: [-4, -20, 168, 204],
  resting: [-4, -20, 168, 204],
} as const;
const STILL_BOX = [0, 0, 160, 180] as const;
const OLD_STILLS: readonly string[] = ["idle", "thinking", "encourage", "celebrate"];

export type FoxMood = keyof typeof POSES;

export function Fox({ mood = "idle", className }: { mood?: FoxMood; className?: string }) {
  const reduced = useReducedMotionPref();
  const [frameX, frameY, frameWidth, frameHeight] = POSES.idle;
  const [x, y, width] = reduced && OLD_STILLS.includes(mood) ? STILL_BOX : POSES[mood];
  return (
    <span aria-hidden="true" className={cn("eh-fox relative block select-none", className)} style={{ aspectRatio: `${frameWidth}/${frameHeight}` }}>
      {mood === "idle" && !reduced ? (
        <FoxIdle />
      ) : (
        <Image
          key={mood}
          src={`/eduhub/mascot-${mood}${reduced ? "" : "-animated"}.svg`}
          alt=""
          width={168}
          height={204}
          unoptimized
          className="absolute h-auto max-w-none"
          style={{ width: `${(width / frameWidth) * 100}%`, left: `${((x - frameX) / frameWidth) * 100}%`, top: `${((y - frameY) / frameHeight) * 100}%` }}
        />
      )}
    </span>
  );
}

const SHOW_MS = 6500;
const LEAP: Keyframe[] = [
  { transform: "scale(1)" },
  { transform: "scale(1.12, .84)", offset: 0.15 },
  { transform: "translateY(-90px) rotate(-8deg) scale(.95, 1.07)", offset: 0.45 },
  { transform: "scale(1.12, .86)", offset: 0.8 },
  { transform: "scale(1)" },
];

/** Rubah yang ganti gerakan sendiri dan bisa disapa. Berhenti berganti saat gerak dikurangi. */
export function FoxShow({ moods, className }: { moods: readonly FoxMood[]; className?: string }) {
  const t = useT();
  const reduced = useReducedMotionPref();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const timer = setTimeout(() => setIndex((value) => value + 1), SHOW_MS);
    return () => clearTimeout(timer);
  }, [index, reduced]);
  function greet(event: MouseEvent<HTMLButtonElement>) {
    setIndex(index + 1);
    if (!reduced) event.currentTarget.animate(LEAP, { duration: 760, easing: "ease-in-out" });
  }
  return (
    <button type="button" onClick={greet} aria-label={t("Sapa rubah")} className={cn("block w-full cursor-pointer rounded-3xl", className)}>
      <span key={index} className={index ? "eh-mood block" : "block"}>
        <Fox mood={moods[index % moods.length]} />
      </span>
    </button>
  );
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
    <span className="block flex-none" style={{ width: size, height: size }}>
      <Image src={`/eduhub/subjects/${id}.svg`} alt="" aria-hidden="true" width={size} height={size} unoptimized className="block h-full w-full object-contain" />
    </span>
  );
}

/** Jumlah pesan chat yang belum dibaca. */
export function UnreadBadge({ count }: { count: number }) {
  const t = useT();
  if (count === 0) return null;
  return (
    <span className="flex-none rounded-full bg-[#B52E47] px-3 py-1 text-base font-black text-white">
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

export function SwitchRow({ label, description, checked, disabled, onToggle }: { label: string; description: string; checked: boolean; disabled?: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between gap-5 border-b-2 border-[#ECEDF5] py-4">
      <div>
        <div className="text-lg font-black">{label}</div>
        <div className="text-base text-[#4A4C66]">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={onToggle}
        className={cn(
          "relative h-11 w-[74px] flex-none cursor-pointer rounded-full border-[2.5px] border-[#24243A] transition-colors disabled:cursor-wait disabled:opacity-60",
          checked ? "bg-[#3CCB82]" : "bg-[#C9CBDE]",
        )}
      >
        <span className={cn("absolute left-1 top-1 h-[31px] w-[31px] rounded-full border-[2.5px] border-[#24243A] bg-white transition-[translate]", checked && "translate-x-[30px]")} />
      </button>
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
      <div className="w-[116px]">
        <Fox mood={mood} />
      </div>
      <h2 className="eh-title text-[28px]">{title}</h2>
      {children ? <div className="text-[#4A4C66]">{children}</div> : null}
      {action ? <div className="mt-2 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

/** Kotak abu-abu berdenyut di tempat isi yang belum sampai. */
export function Sk({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" className={cn("eh-sk block rounded-lg", className)} style={style} />;
}

/** Tab yang mengganti isi halaman: tetap menempel di atas panel saat isinya digulir. */
export function PinnedBar({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("sticky top-[var(--appbar,0px)] z-10 -mx-5 bg-white px-5 py-3 md:top-0 md:-mx-7 md:px-7", className)}>{children}</div>;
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

export function FormError({ children }: { children: ReactNode }) {
  const t = useT();
  return children ? (
    <p role="alert" className="font-extrabold text-[#96203A]">
      {typeof children === "string" ? t(children) : children}
    </p>
  ) : null;
}
