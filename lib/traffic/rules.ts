// lib/traffic/rules.ts
// Aturan trafik murni: nama halaman, asal kunjungan, perangkat, dan sidik harian. Tanpa I/O.
import { createHmac } from "node:crypto";

export const TRAFFIC_TIMEZONE = "Asia/Jakarta";
/** Perpindahan di dalam EduHub; tidak dihitung sebagai kunjungan baru. */
export const INTERNAL_SOURCE = "Dalam EduHub";

// Urutan penting: yang lebih khusus lebih dulu. Labelnya terbatas supaya ID tidak pernah tersimpan.
const PAGES: [RegExp, string][] = [
  [/^\/$/, "Landing"],
  [/^\/login$/, "Masuk"],
  [/^\/register$/, "Daftar"],
  [/^\/learn$/, "Pilih mapel"],
  [/^\/learn\/start$/, "Pilih kelas"],
  [/^\/learn\/subjects\//, "Bab"],
  [/^\/learn\/(new|generations)(\/|$)/, "Bikin petualangan"],
  [/^\/learn\/adventures\/[^/]+\/play\//, "Latihan"],
  [/^\/learn\/adventures\//, "Peta petualangan"],
  [/^\/learn\/library$/, "Pustaka"],
  [/^\/learn\/leaderboard$/, "Peringkat"],
  [/^\/learn\/classes$/, "Kelas"],
  [/^\/settings$/, "Profil"],
  [/^\/teacher(\/|$)/, "Studio guru"],
  [/^\/(exam|dashboard)(\/|$)/, "UjianKu klasik"],
];

const SOURCES: [RegExp, string][] = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "WhatsApp"],
  [/(^|\.)(facebook\.com|fb\.com)$/, "Facebook"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
  [/(^|\.)(x\.com|twitter\.com|t\.co)$/, "X"],
  [/(^|\.)github\.com$/, "GitHub"],
];

export function pageLabel(path: string): string {
  return PAGES.find(([pattern]) => pattern.test(path))?.[1] ?? "Lainnya";
}

/** Browser bawaan aplikasi sering tidak mengirim perujuk, jadi user agent dicek juga. */
export function sourceLabel(referrer: string, ownHost: string, userAgent: string): string {
  const from = URL.canParse(referrer) ? new URL(referrer) : null;
  // Muat ulang dari halaman sendiri atau baru balik dari login Google: orangnya sudah di sini.
  if (from && (from.host === ownHost || from.hostname === "accounts.google.com")) return INTERNAL_SOURCE;
  if (/Instagram/i.test(userAgent)) return "Instagram";
  if (/FBAN|FBAV/.test(userAgent)) return "Facebook";
  if (!from) return "Langsung";
  return SOURCES.find(([pattern]) => pattern.test(from.hostname))?.[1] ?? "Situs lain";
}

export function deviceLabel(userAgent: string): string {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent)) return "Tablet";
  return /Mobi|iPhone|Android/i.test(userAgent) ? "HP" : "Laptop";
}

export function isBot(userAgent: string): boolean {
  return !userAgent || /bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget|python|node/i.test(userAgent);
}

/** Tanggal ikut dicampur, jadi orang yang sama tidak bisa dihubungkan antar hari. */
export function visitorHash(day: string, ip: string, userAgent: string, secret: string): string {
  return createHmac("sha256", secret).update(`${day}|${ip}|${userAgent}`).digest("hex").slice(0, 32);
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}***@${domain ?? ""}`;
}
