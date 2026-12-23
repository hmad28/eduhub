import { Flame, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type RewardPillKind = "xp" | "streak";

export interface RewardPillProps {
  kind: RewardPillKind;
  value: number;
  label?: string;
  activeToday?: boolean;
  className?: string;
}

/**
 * Compact pill displaying verified XP or daily learning streak with high contrast.
 */
export function RewardPill({
  kind,
  value,
  label,
  activeToday = false,
  className,
}: RewardPillProps) {
  const safeValue = Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;

  if (kind === "xp") {
    return (
      <span
        className={cn(
          "inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#D49720] px-3.5 py-1 text-sm font-bold tabular-nums",
          "bg-[var(--eduhub-reward-gold)] text-[var(--eduhub-reward-gold-text)]",
          className,
        )}
      >
        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{safeValue} XP</span>
        {label ? <span className="sr-only">{label}</span> : null}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3.5 py-1 text-sm font-bold tabular-nums",
        activeToday
          ? "border-[var(--eduhub-warning)]/40 bg-[var(--eduhub-warning-soft)] text-[var(--eduhub-warning)]"
          : "border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] text-[var(--eduhub-text)]",
        className,
      )}
    >
      <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{safeValue} hari</span>
      {label ? <span className="sr-only">{label}</span> : null}
    </span>
  );
}
