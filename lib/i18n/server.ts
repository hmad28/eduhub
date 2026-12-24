// lib/i18n/server.ts
import type { Metadata } from "next";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import type { SupportedLocale } from "@/types/eduhub";
import { en } from "./en";
import { createTranslate, LOCALE_COOKIE, resolveLocale, type Translate } from "./translate";

export const getLocale = cache(async (): Promise<SupportedLocale> => {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  return resolveLocale(jar.get(LOCALE_COOKIE)?.value, head.get("accept-language"));
});

/** Judul tab untuk halaman setelah login. Halaman ini tidak diindeks mesin pencari. */
export const pageMetadata = (title: string) => async (): Promise<Metadata> => ({
  title: `${(await getT())(title)} | EduHub`,
  robots: { index: false, follow: false },
});

export async function getT(): Promise<Translate> {
  return createTranslate((await getLocale()) === "en" ? en : null);
}
