"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Fox, type FoxMood } from "@/components/eduhub/ui";
import { useT } from "@/components/i18n/LocaleProvider";

/** Kotak dialog ujian. Fokus terkunci dan Escape menutup lewat <dialog> bawaan. */
export function ExamDialog({ title, mood, onClose, children }: { title: string; mood?: FoxMood; onClose: () => void; children: ReactNode }) {
  const t = useT();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="eh eh-pop m-auto max-h-[calc(100dvh-32px)] w-[min(440px,calc(100vw-32px))] overflow-y-auto rounded-[28px] border-[2.5px] border-[#24243A] bg-white p-0 backdrop:bg-[#24243A]/50"
    >
      <div className="p-6">
        <button type="button" onClick={onClose} aria-label={t("Tutup")} className="eh-up float-right -mr-2 -mt-2 grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-[#5A5D75]">
          <X aria-hidden="true" className="h-6 w-6" strokeWidth={3} />
        </button>
        {mood ? (
          <div className="mx-auto mb-3 w-[104px] translate-x-[18px]">
            <Fox mood={mood} />
          </div>
        ) : null}
        <h2 className={mood ? "eh-title clear-both mb-2 text-center text-[27px]" : "eh-title mb-4 text-[27px]"}>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
