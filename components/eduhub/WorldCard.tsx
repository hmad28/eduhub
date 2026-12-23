import Link from "next/link";
import { ArrowRight, BookOpen, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/eduhub/ProgressBar";
import type { AdventureThemeId } from "@/types/eduhub";

export interface WorldCardProps {
  title: string;
  description?: string;
  context: "personal" | "classroom";
  contextLabel?: string;
  accent?: AdventureThemeId;
  completedNodes: number;
  totalNodes: number;
  needsReviewCount?: number;
  href: string;
  ctaLabel: string;
  className?: string;
}

const ACCENT_MAP: Record<
  AdventureThemeId,
  { bar: string; badgeBg: string; badgeText: string; iconBg: string }
> = {
  indigo: {
    bar: "bg-[var(--eduhub-unit-indigo)]",
    badgeBg: "bg-[var(--eduhub-unit-indigo-soft)]",
    badgeText: "text-[var(--eduhub-unit-indigo)]",
    iconBg: "bg-[var(--eduhub-unit-indigo-soft)] text-[var(--eduhub-unit-indigo)]",
  },
  emerald: {
    bar: "bg-[var(--eduhub-unit-emerald)]",
    badgeBg: "bg-[var(--eduhub-unit-emerald-soft)]",
    badgeText: "text-[var(--eduhub-unit-emerald)]",
    iconBg:
      "bg-[var(--eduhub-unit-emerald-soft)] text-[var(--eduhub-unit-emerald)]",
  },
  amber: {
    bar: "bg-[var(--eduhub-unit-amber)]",
    badgeBg: "bg-[var(--eduhub-unit-amber-soft)]",
    badgeText: "text-[var(--eduhub-unit-amber)]",
    iconBg: "bg-[var(--eduhub-unit-amber-soft)] text-[var(--eduhub-unit-amber)]",
  },
  sky: {
    bar: "bg-[var(--eduhub-unit-sky)]",
    badgeBg: "bg-[var(--eduhub-unit-sky-soft)]",
    badgeText: "text-[var(--eduhub-unit-sky)]",
    iconBg: "bg-[var(--eduhub-unit-sky-soft)] text-[var(--eduhub-unit-sky)]",
  },
  rose: {
    bar: "bg-[var(--eduhub-unit-rose)]",
    badgeBg: "bg-[var(--eduhub-unit-rose-soft)]",
    badgeText: "text-[var(--eduhub-unit-rose)]",
    iconBg: "bg-[var(--eduhub-unit-rose-soft)] text-[var(--eduhub-unit-rose)]",
  },
};

/**
 * Adventure world card supporting all five unit accents without nested interactive controls.
 */
export function WorldCard({
  title,
  description,
  context,
  contextLabel,
  accent = "indigo",
  completedNodes,
  totalNodes,
  needsReviewCount = 0,
  href,
  ctaLabel,
  className,
}: WorldCardProps) {
  const styles = ACCENT_MAP[accent];
  const resolvedContextLabel =
    contextLabel ?? (context === "classroom" ? "Kelas" : "Pribadi");

  return (
    <article
      className={cn(
        "flex h-full min-w-0 flex-col overflow-hidden rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)]",
        className,
      )}
    >
      <div className={cn("h-1.5 w-full", styles.bar)} aria-hidden="true" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div
            aria-hidden="true"
            className={cn(
              "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px]",
              styles.iconBg,
            )}
          >
            {context === "classroom" ? (
              <Users className="h-5 w-5" />
            ) : (
              <BookOpen className="h-5 w-5" />
            )}
          </div>
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold",
              styles.badgeBg,
              styles.badgeText,
            )}
          >
            {resolvedContextLabel}
          </span>
        </div>

        <h3 className="mt-4 font-display text-lg font-bold leading-snug text-[var(--eduhub-text)]">
          {title}
        </h3>
        {description ? (
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--eduhub-muted)]">
            {description}
          </p>
        ) : null}

        <div className="mt-4">
          <ProgressBar
            value={completedNodes}
            max={totalNodes}
            accent={accent}
            label={`Progres ${title}`}
            showValue
          />
          {needsReviewCount > 0 ? (
            <p className="mt-2 inline-flex rounded-full bg-[var(--eduhub-warning-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--eduhub-warning)]">
              {needsReviewCount} topik disarankan ditinjau ulang
            </p>
          ) : null}
        </div>

        <div className="mt-auto pt-5">
          <Link
            href={href}
            className={cn(
              "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[14px] px-4 py-2.5 text-sm font-semibold",
              "border-2 border-[var(--eduhub-border-strong)] bg-[var(--eduhub-surface)] text-[var(--eduhub-text)]",
              "transition-colors duration-150 hover:border-[var(--eduhub-primary)] hover:bg-[var(--eduhub-primary-soft)]/50",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eduhub-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--eduhub-surface)]",
            )}
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
