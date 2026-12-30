"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Fox, type FoxMood } from "./ui";
import { useT } from "@/components/i18n/LocaleProvider";

/** Lembar dari bawah di HP, kotak di tengah di layar lebar. Fokus terkunci dan Escape menutup lewat <dialog> bawaan. */
export function Sheet({ title, mood, onClose, children }: { title: string; mood?: FoxMood; onClose: () => void; children: ReactNode }) {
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
      className="eh eh-dialog overflow-y-auto bg-white p-0 md:m-auto md:max-h-[calc(100dvh-32px)] md:w-[min(440px,calc(100vw-32px))] md:rounded-[30px] md:shadow-[0_10px_0_rgb(28_10_60/.35)] backdrop:bg-[#200840]/70"
    >
      <div className="p-6 max-md:px-5 max-md:pt-3">
        <button type="button" onClick={onClose} aria-label={t("Tutup")} className="eh-up float-right -mr-2 -mt-2 grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-[#5B4A80]">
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
