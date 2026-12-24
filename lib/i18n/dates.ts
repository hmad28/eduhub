// lib/i18n/dates.ts
/** Penanda bahasa untuk format tanggal dan angka, mengikuti bahasa halaman. */
export const localeTag = () => (typeof document !== "undefined" && document.documentElement.lang === "en" ? "en-GB" : "id-ID");
