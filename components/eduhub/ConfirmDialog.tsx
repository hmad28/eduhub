"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useT } from "@/components/i18n/LocaleProvider";

/** Kotak konfirmasi di atas <dialog> bawaan: fokus terkunci dan Escape menutup tanpa kode tambahan. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  busy,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="eh eh-dialog bg-white md:m-auto md:w-[min(440px,calc(100vw-32px))] md:rounded-[30px] md:p-7 md:shadow-[0_10px_0_rgb(28_10_60/.35)] backdrop:bg-[#200840]/70"
    >
      <div className="max-md:px-5 max-md:pb-5 max-md:pt-4">
      <h2 className="eh-title text-[27px]">{title}</h2>
      <div className="mt-2 text-[#4B3F6B]">{children}</div>
      <div className="mt-6 flex justify-end gap-3 max-md:[&>button]:flex-1">
        <button type="button" className="eh-btn eh-btn-white" disabled={busy} onClick={onClose}>
          {t("Batal")}
        </button>
        <button type="button" className="eh-btn eh-btn-danger" disabled={busy} onClick={onConfirm}>
          {busy ? t("Sebentar") : confirmLabel}
        </button>
      </div>
      </div>
    </dialog>
  );
}
