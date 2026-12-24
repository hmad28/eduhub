"use client";

import type { ReactNode } from "react";
import { en } from "@/lib/i18n/en";
import { setClientTranslate } from "@/lib/i18n/client";
import { createTranslate } from "@/lib/i18n/translate";
import { LocaleContext } from "./LocaleProvider";

const value = { locale: "en" as const, t: createTranslate(en) };
setClientTranslate(value.t);

export default function EnglishProvider({ children }: { children: ReactNode }) {
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
