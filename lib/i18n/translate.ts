// lib/i18n/translate.ts
// Teks Indonesia di kode sekaligus menjadi kunci terjemahannya. Tanpa I/O.
import type { SupportedLocale } from "../../types/eduhub.ts";

export type Dictionary = Readonly<Record<string, string>>;
export type Variables = Readonly<Record<string, string | number | false | null | undefined>>;
export type Translate = (text: string, variables?: Variables) => string;

export const LOCALE_COOKIE = "eduhub_lang";
export const isLocale = (value: unknown): value is SupportedLocale => value === "id" || value === "en";

/** Penanda untuk teks di luar komponen. Terjemahannya dipasang di tempat teks itu ditampilkan. */
export const msg = (text: string) => text;

function lookup(dictionary: Dictionary, text: string): string {
  const exact = dictionary[text];
  if (exact !== undefined) return exact;
  // Pesan server sudah memuat angka, misalnya "Tunggu 37 detik". Cocokkan polanya: "Tunggu {0} detik".
  const numbers: string[] = [];
  const pattern = text.replace(/\d+(?:[.,]\d+)*/g, (number) => `{${numbers.push(number) - 1}}`);
  const found = numbers.length ? dictionary[pattern] : undefined;
  return found ? found.replace(/\{(\d+)\}/g, (_, index) => numbers[Number(index)] ?? "") : text;
}

export function createTranslate(dictionary: Dictionary | null): Translate {
  return (text, variables) => {
    const translated = dictionary ? lookup(dictionary, text) : text;
    if (!variables) return translated;
    // "{n|stop|stops}" memilih bentuk tunggal atau jamak, karena bahasa Inggris membedakannya.
    const counted = translated.replace(/\{(\w+)\|([^|}]*)\|([^}]*)\}/g, (_, name, one, many) => (String(variables[name]) === "1" ? one : many));
    return counted.replace(/\{(\w+)\}/g, (whole, name) => {
      if (!(name in variables)) return whole;
      const value = variables[name];
      return value === null || value === undefined || value === false ? "" : String(value);
    });
  };
}

/** Bahasa pilihan pengguna, atau bahasa browser saat pertama datang. */
export function resolveLocale(saved: string | undefined, acceptLanguage: string | null): SupportedLocale {
  if (isLocale(saved)) return saved;
  const first = acceptLanguage?.split(",")[0]?.trim().toLowerCase() ?? "";
  // Browser berbahasa Jawa, Sunda, dan Melayu lebih dekat ke bahasa Indonesia.
  return !first || first === "*" || /^(id|in|ms|jv|su)\b/.test(first) ? "id" : "en";
}
