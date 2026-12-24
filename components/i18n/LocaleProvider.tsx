"use client";

import { createContext, useContext, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { SupportedLocale } from "@/types/eduhub";
import { createTranslate, type Translate } from "@/lib/i18n/translate";

interface LocaleValue {
  locale: SupportedLocale;
  t: Translate;
}

export const LocaleContext = createContext<LocaleValue>({ locale: "id", t: createTranslate(null) });

// Kamus Inggris dimuat terpisah supaya pengguna bahasa Indonesia tidak ikut mengunduhnya.
const EnglishProvider = dynamic(() => import("./EnglishProvider"));

export function LocaleProvider({ locale, children }: { locale: SupportedLocale; children: ReactNode }) {
  return locale === "en" ? <EnglishProvider>{children}</EnglishProvider> : children;
}

export const useT = () => useContext(LocaleContext).t;
export const useLocale = () => useContext(LocaleContext).locale;
