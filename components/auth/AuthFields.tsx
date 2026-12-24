"use client";

import { useState, type InputHTMLAttributes } from "react";
import { useT } from "@/components/i18n/LocaleProvider";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  id: string;
  label: string;
  value: string;
  onValue: (value: string) => void;
};

export function AuthField({ id, label, onValue, ...input }: Props) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-extrabold">
        {label}
      </label>
      <input id={id} required className="eh-field" onChange={(event) => onValue(event.target.value)} {...input} />
    </div>
  );
}

export function PasswordField({ note, ...props }: Props & { note?: string }) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <AuthField {...props} type={visible ? "text" : "password"} aria-describedby={note ? `${props.id}-catatan` : undefined} />
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <button type="button" aria-pressed={visible} onClick={() => setVisible(!visible)} className="min-h-11 cursor-pointer text-base font-extrabold text-[#4830A9]">
          {visible ? t("Sembunyikan sandi") : t("Lihat sandi")}
        </button>
        {note ? (
          <span id={`${props.id}-catatan`} className="text-base text-[#4A4C66]">
            {note}
          </span>
        ) : null}
      </div>
    </div>
  );
}
