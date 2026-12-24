"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotionPref } from "@/hooks/eduhub/useReducedMotionPref";

/** Ilustrasi SVG dari public/eduhub. Lebarnya mengikuti wadah. */
export function Art({
  src,
  alt = "",
  className,
  priority,
}: {
  src: string;
  alt?: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={`/eduhub/${src}.svg`}
      alt={alt}
      width={400}
      height={270}
      unoptimized
      priority={priority}
      aria-hidden={alt ? undefined : true}
      className={cn("block h-auto w-full select-none", className)}
    />
  );
}

export type FoxMood = "idle" | "thinking" | "encourage" | "celebrate";

export function Fox({ mood = "idle", className }: { mood?: FoxMood; className?: string }) {
  const reduced = useReducedMotionPref();
  return <Art src={`mascot-${mood}${reduced ? "" : "-animated"}`} className={className} />;
}

export function Cloud({ className, delay = 0 }: { className?: string; delay?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 70"
      className={cn("eh-drift pointer-events-none absolute", className)}
      style={{ animationDelay: `-${delay}s` }}
    >
      <path
        d="M22 62a20 20 0 0 1 2-40 30 30 0 0 1 56-6 24 24 0 0 1 40 14 17 17 0 0 1 8 32z"
        fill="#fff"
        opacity=".85"
      />
    </svg>
  );
}

export function SubjectIcon({ id, size = 36 }: { id: string; size?: number }) {
  return (
    <span className="block flex-none" style={{ width: size, height: size }}>
      <Image
        src={`/eduhub/subjects/${id}.svg`}
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        unoptimized
        className="block h-full w-full object-contain"
      />
    </span>
  );
}

/** Jumlah pesan chat yang belum dibaca. */
export function UnreadBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="flex-none rounded-full bg-[#B52E47] px-3 py-1 text-base font-black text-white">
      {count > 99 ? "99+" : count} <span className="max-sm:sr-only">baru</span>
    </span>
  );
}

export function Meter({
  value,
  max,
  label,
  className,
  tone = "#3CCB82",
  track = "#E7E8F2",
}: {
  value: number;
  max: number;
  label: string;
  className?: string;
  tone?: string;
  track?: string;
}) {
  const percent = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      className={cn("h-4 overflow-hidden rounded-full", className)}
      style={{ background: track }}
    >
      <div
        className="eh-fill h-full rounded-full transition-[width] duration-700"
        style={{ width: `${percent}%`, background: tone }}
      />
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
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SwitchRow({
  label,
  description,
  checked,
  disabled,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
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
          checked ? "bg-[#3CCB82]" : "bg-[#C9CBDE]"
        )}
      >
        <span
          className={cn(
            "absolute left-1 top-1 h-[31px] w-[31px] rounded-full border-[2.5px] border-[#24243A] bg-white transition-transform",
            checked && "translate-x-[30px]"
          )}
        />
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

export function Loaded<T>({
  state,
  loading = "Sebentar, ya",
  children,
}: {
  state: { data: T | null; error: string | null; reload: () => void };
  loading?: string;
  children: (data: T) => ReactNode;
}) {
  if (state.data !== null) return <>{children(state.data)}</>;
  if (state.error !== null) {
    return (
      <StateMessage
        role="alert"
        title="Belum berhasil dibuka"
        action={
          <button type="button" className="eh-btn eh-btn-primary" onClick={state.reload}>
            Coba lagi
          </button>
        }
      >
        {state.error}
      </StateMessage>
    );
  }
  return <StateMessage role="status" title={loading} />;
}

export function FormError({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className="font-extrabold text-[#96203A]">
      {children}
    </p>
  ) : null;
}
