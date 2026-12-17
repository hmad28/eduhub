import { AlertCircle, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  AdventureButton,
  type AdventureButtonVariant,
} from "@/components/eduhub/AdventureButton";
import { EduMascot } from "@/components/eduhub/EduMascot";

export interface LoadingStateCardProps {
  title?: string;
  description?: string;
  rows?: number;
  className?: string;
}

/**
 * Structured skeleton loading card with polite screen-reader announcement.
 */
export function LoadingStateCard({
  title = "Memuat halaman belajar...",
  description = "Menyiapkan materi dan progres terbarumu.",
  rows = 3,
  className,
}: LoadingStateCardProps) {
  const rowCount = Math.max(1, Math.min(rows, 6));

  return (
    <section
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        "rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] p-5 sm:p-6 shadow-xs",
        className,
      )}
    >
      <span className="sr-only">{title}</span>
      <div className="mb-4 flex items-center gap-3">
        <div
          aria-hidden="true"
          className="h-11 w-11 shrink-0 animate-pulse rounded-[14px] bg-[var(--eduhub-primary-soft)]"
        />
        <div className="min-w-0 flex-1 space-y-2">
          <div
            aria-hidden="true"
            className="h-4 w-2/3 max-w-[220px] animate-pulse rounded-md bg-[var(--eduhub-border)]"
          />
          <p className="text-sm text-[var(--eduhub-muted)]">{description}</p>
        </div>
      </div>

      <div aria-hidden="true" className="space-y-3">
        {Array.from({ length: rowCount }).map((_, index) => (
          <div
            key={index}
            className={cn(
              "h-4 animate-pulse rounded-md bg-[var(--eduhub-primary-soft)]",
              index === rowCount - 1 ? "w-4/5" : "w-full",
            )}
          />
        ))}
      </div>
    </section>
  );
}

export interface EmptyStateCardProps {
  title: string;
  description: string;
  mood?: "idle" | "resting";
  actionLabel?: string;
  onAction?: () => void;
  actionVariant?: AdventureButtonVariant;
  className?: string;
}

/**
 * Honest empty-state card featuring the EduHub learning companion and an optional actionable CTA.
 */
export function EmptyStateCard({
  title,
  description,
  mood = "idle",
  actionLabel,
  onAction,
  actionVariant = "primary",
  className,
}: EmptyStateCardProps) {
  return (
    <section
      className={cn(
        "flex flex-col items-center rounded-[18px] border border-[var(--eduhub-border)] bg-[var(--eduhub-surface)] px-5 py-8 text-center sm:px-8",
        className,
      )}
    >
      <EduMascot mood={mood} size="md" decorative className="mb-4" />
      <h2 className="font-display text-xl font-bold text-[var(--eduhub-text)] sm:text-2xl">
        {title}
      </h2>
      <p className="mt-2 max-w-md text-base leading-relaxed text-[var(--eduhub-muted)]">
        {description}
      </p>
      {actionLabel && onAction ? (
        <div className="mt-6">
          <AdventureButton variant={actionVariant} onClick={onAction}>
            {actionLabel}
          </AdventureButton>
        </div>
      ) : null}
    </section>
  );
}

export interface ErrorStateCardProps {
  title?: string;
  message: string;
  hint?: string;
  onRetry?: () => void;
  retryLabel?: string;
  retrying?: boolean;
  className?: string;
}

/**
 * Calm recovery card with alert semantics and an interactive retry trigger.
 */
export function ErrorStateCard({
  title = "Belum berhasil memuat data",
  message,
  hint = "Periksa koneksi internetmu atau coba muat ulang sebentar lagi.",
  onRetry,
  retryLabel = "Coba Lagi",
  retrying = false,
  className,
}: ErrorStateCardProps) {
  return (
    <section
      role="alert"
      className={cn(
        "rounded-[18px] border border-[var(--eduhub-danger)]/30 bg-[var(--eduhub-surface)] p-5 sm:p-6",
        className,
      )}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div
          aria-hidden="true"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--eduhub-danger-soft)] text-[var(--eduhub-danger)]"
        >
          <AlertCircle className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-bold text-[var(--eduhub-text)] sm:text-xl">
            {title}
          </h2>
          <p className="mt-1.5 text-base leading-relaxed text-[var(--eduhub-text)]">
            {message}
          </p>
          {hint ? (
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--eduhub-muted)]">
              {hint}
            </p>
          ) : null}
          {onRetry ? (
            <div className="mt-4">
              <AdventureButton
                variant="secondary"
                onClick={onRetry}
                loading={retrying}
                leftIcon={<RotateCw className="h-4 w-4" />}
              >
                {retryLabel}
              </AdventureButton>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
