"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type AdventureButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "destructive";

export type AdventureButtonSize = "md" | "lg";

export interface AdventureButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AdventureButtonVariant;
  size?: AdventureButtonSize;
  loading?: boolean;
  loadingText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<AdventureButtonVariant, string> = {
  primary: [
    "bg-[var(--eduhub-primary)] text-white border border-transparent",
    "shadow-[0_4px_0_var(--eduhub-primary-pressed)]",
    "hover:bg-[#583CC8]",
    "eduhub-tactile-press active:translate-y-[2px] active:shadow-[0_2px_0_var(--eduhub-primary-pressed)]",
    "focus-visible:ring-[var(--eduhub-primary)]",
    "disabled:opacity-60 disabled:shadow-[0_2px_0_var(--eduhub-primary-pressed)] disabled:translate-y-0 disabled:hover:bg-[var(--eduhub-primary)]",
  ].join(" "),
  secondary: [
    "bg-[var(--eduhub-surface)] text-[var(--eduhub-text)] border-2 border-[var(--eduhub-border-strong)]",
    "hover:border-[var(--eduhub-primary)] hover:bg-[var(--eduhub-primary-soft)]/50",
    "active:bg-[var(--eduhub-primary-soft)]",
    "focus-visible:ring-[var(--eduhub-primary)]",
    "disabled:opacity-55 disabled:hover:border-[var(--eduhub-border-strong)] disabled:hover:bg-[var(--eduhub-surface)]",
  ].join(" "),
  ghost: [
    "bg-transparent text-[var(--eduhub-text)] border border-transparent",
    "hover:bg-[var(--eduhub-primary-soft)] hover:text-[var(--eduhub-primary-pressed)]",
    "active:bg-[var(--eduhub-primary-soft)]",
    "focus-visible:ring-[var(--eduhub-primary)]",
    "disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-[var(--eduhub-text)]",
  ].join(" "),
  destructive: [
    "bg-[var(--eduhub-danger)] text-white border border-transparent",
    "hover:bg-[#9D253B]",
    "active:bg-[#891F32]",
    "focus-visible:ring-[var(--eduhub-danger)]",
    "disabled:opacity-55 disabled:hover:bg-[var(--eduhub-danger)]",
  ].join(" "),
};

const SIZE_CLASSES: Record<AdventureButtonSize, string> = {
  md: "min-h-[44px] min-w-[44px] px-5 py-2.5 text-base",
  lg: "min-h-[48px] min-w-[44px] px-6 py-3 text-base sm:text-lg",
};

/**
 * Tactile, accessible action button aligned with EduHub design tokens.
 */
export const AdventureButton = forwardRef<
  HTMLButtonElement,
  AdventureButtonProps
>(function AdventureButton(
  {
    variant = "primary",
    size = "md",
    loading = false,
    loadingText,
    leftIcon,
    rightIcon,
    fullWidth = false,
    disabled = false,
    type = "button",
    className,
    children,
    ...rest
  },
  ref,
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[14px] font-semibold leading-snug",
        "transition-[background-color,border-color,box-shadow,transform,translate,opacity] duration-150 ease-out",
        "select-none cursor-pointer disabled:cursor-not-allowed",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--eduhub-bg)]",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
          <span>{loadingText ?? children}</span>
          {!loadingText ? <span className="sr-only">Sedang memproses</span> : null}
        </>
      ) : (
        <>
          {leftIcon ? (
            <span className="inline-flex shrink-0 items-center" aria-hidden="true">
              {leftIcon}
            </span>
          ) : null}
          <span>{children}</span>
          {rightIcon ? (
            <span className="inline-flex shrink-0 items-center" aria-hidden="true">
              {rightIcon}
            </span>
          ) : null}
        </>
      )}
    </button>
  );
});
