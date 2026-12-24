// lib/i18n/client.ts
// Penerjemah untuk kode browser di luar komponen, misalnya pesan gagal dari API.
import { createTranslate, type Translate } from "./translate";

let current: Translate = createTranslate(null);

export function setClientTranslate(translate: Translate): void {
  // Di server satu proses melayani banyak pengguna, jadi bahasanya tidak boleh menempel di sini.
  if (typeof window !== "undefined") current = translate;
}

export const clientT: Translate = (text, variables) => current(text, variables);
