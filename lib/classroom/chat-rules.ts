// lib/classroom/chat-rules.ts
// Aturan isi pesan grup chat. Tanpa I/O.
import type { ClassChatDTO } from "../../types/eduhub.ts";

export const MESSAGE_MAX = 500;

const PHONE = /(?:\+?62|\b0)[\s.-]?8(?:[\s.-]?\d){7,11}/;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const LINK = /https?:\/\/|\bwww\.|\b[a-z0-9-]+\.(?:com|id|net|org|io|me|gg|ly|link|xyz|app|co|site|online)\b/i;

/** Karakter kendali dan pembalik arah teks dibuang; baris kosong beruntun dirapatkan. */
export function cleanMessage(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Murid tidak boleh membagikan kontak atau link, supaya obrolan tetap di dalam kelas. */
export function sharesContact(text: string): boolean {
  return PHONE.test(text) || EMAIL.test(text) || LINK.test(text);
}

/** Gabungkan halaman terbaru dengan pesan lama yang sudah dimuat. */
export function mergeLatest(current: ClassChatDTO | null, latest: ClassChatDTO): ClassChatDTO {
  const first = latest.messages[0];
  const overlap = current && first ? current.messages.findIndex((message) => message.id === first.id) : -1;
  // Tanpa irisan berarti ada pesan yang terlewat di antaranya, jadi mulai lagi dari halaman terbaru.
  if (!current || overlap <= 0) return latest;
  return { ...latest, messages: [...current.messages.slice(0, overlap), ...latest.messages], hasOlder: current.hasOlder };
}
