"use client";

import { api } from "@/components/eduhub/api";
import { LOCALE_COOKIE } from "@/lib/i18n/translate";
import { cn } from "@/lib/utils";
import type { SupportedLocale } from "@/types/eduhub";
import { useLocale } from "./LocaleProvider";

const LANGUAGES: { value: SupportedLocale; short: string; name: string }[] = [
  { value: "id", short: "ID", name: "Bahasa Indonesia" },
  { value: "en", short: "EN", name: "English" },
];

async function choose(locale: SupportedLocale, signedIn: boolean) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  // Kue sudah cukup untuk mengganti bahasa; preferensi akun hanya pelengkap.
  if (signedIn) await api("/me/preferences", { method: "PATCH", body: { locale } }).catch(() => undefined);
  location.reload();
}

/** Pemilih bahasa. Namanya sengaja tidak diterjemahkan supaya selalu bisa dikenali. */
export function LanguageSwitch({
  full = false,
  dark = false,
  signedIn = false,
  className,
}: {
  full?: boolean;
  dark?: boolean;
  signedIn?: boolean;
  className?: string;
}) {
  const locale = useLocale();
  return (
    <div role="group" aria-label="Bahasa / Language" className={cn("flex w-max rounded-full p-1", dark ? "bg-[#3D2B95]" : "bg-[#F1F1F8]", className)}>
      {LANGUAGES.map((item) => {
        const on = item.value === locale;
        return (
          <button
            key={item.value}
            type="button"
            lang={item.value}
            aria-label={item.name}
            aria-pressed={on}
            onClick={() => {
              if (!on) void choose(item.value, signedIn);
            }}
            className={cn(
              "eh-up min-h-11 min-w-11 cursor-pointer rounded-full px-3 text-base font-black",
              full && "px-5",
              dark ? (on ? "bg-white text-[#30207A]" : "text-white hover:bg-[#4B35A8]") : on ? "bg-white text-[#4830A9]" : "text-[#4A4C66] hover:bg-white/60"
            )}
          >
            {full ? item.name : item.short}
          </button>
        );
      })}
    </div>
  );
}
