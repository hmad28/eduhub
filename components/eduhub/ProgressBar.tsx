import { cn } from "@/lib/utils";
import type { AdventureThemeId } from "@/types/eduhub";

export interface ProgressBarProps {
  value: number;
  max: number;
  accent?: AdventureThemeId;
  label: string;
  showValue?: boolean;
  className?: string;
}

const ACCENT_STYLES: Record<
  AdventureThemeId,
  { fill: string; track: string }
> = {
  indigo: {
    fill: "bg-[var(--eduhub-unit-indigo)]",
    track: "bg-[var(--eduhub-unit-indigo-soft)]",
  },
  emerald: {
    fill: "bg-[var(--eduhub-unit-emerald)]",
    track: "bg-[var(--eduhub-unit-emerald-soft)]",
  },
  amber: {
    fill: "bg-[var(--eduhub-unit-amber)]",
    track: "bg-[var(--eduhub-unit-amber-soft)]",
  },
  sky: {
    fill: "bg-[var(--eduhub-unit-sky)]",
    track: "bg-[var(--eduhub-unit-sky-soft)]",
  },
  rose: {
    fill: "bg-[var(--eduhub-unit-rose)]",
    track: "bg-[var(--eduhub-unit-rose-soft)]",
  },
};

/**
 * Determinate progress bar supporting all five EduHub unit accents.
 */
export function ProgressBar({
  value,
  max,
  accent = "indigo",
  label,
  showValue = false,
  className,
}: ProgressBarProps) {
  const safeMax = Number.isFinite(max) && max > 0 ? Math.floor(max) : 1;
  const safeValue = Number.isFinite(value)
    ? Math.max(0, Math.min(Math.floor(value), safeMax))
    : 0;
  const percent = Math.round((safeValue / safeMax) * 100);
  const styles = ACCENT_STYLES[accent];

  return (
    <div className={cn("w-full min-w-0", className)}>
      {showValue ? (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
          <span className="truncate font-medium text-[var(--eduhub-text)]">
            {label}
          </span>
          <span className="shrink-0 tabular-nums font-semibold text-[var(--eduhub-muted)]">
            {safeValue}/{safeMax} ({percent}%)
          </span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={safeValue}
        className={cn(
          "h-3 w-full overflow-hidden rounded-full border border-[var(--eduhub-border)]",
          styles.track,
        )}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300 ease-out",
            styles.fill,
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
