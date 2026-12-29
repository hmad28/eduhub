// lib/guest/rules.ts
// Aturan tamu murni: isi cookie dan penanda akun sementara. Tanpa I/O.
import { createHmac, timingSafeEqual } from "node:crypto";

export { GUEST_COOKIE } from "./cookie-name.ts";

export const GUEST_DAYS = 7;
export const GUEST_MAX_AGE_SEC = GUEST_DAYS * 86_400;

/**
 * Tamu disimpan sebagai baris `users` dengan alamat di domain ini, supaya semua aturan akses dan penilaian
 * yang sudah ada tetap berlaku. `.invalid` dicadangkan RFC 2606, jadi tidak mungkin milik orang sungguhan.
 */
export const GUEST_EMAIL_DOMAIN = "tamu.eduhub.invalid";
export const guestEmail = (id: string) => `${id}@${GUEST_EMAIL_DOMAIN}`;
export const isGuestEmail = (email: string) => email.trim().toLowerCase().endsWith(`@${GUEST_EMAIL_DOMAIN}`);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const signature = (payload: string, secret: string) => createHmac("sha256", secret).update(`tamu|${payload}`).digest("base64url");

export function sealGuest(id: string, issuedAtSec: number, secret: string): string {
  const payload = `${id}.${issuedAtSec}`;
  return `${payload}.${signature(payload, secret)}`;
}

/** Mengembalikan ID tamu, atau null bila cookie-nya diubah, kedaluwarsa, atau rusak. */
export function openGuest(value: string | undefined, nowSec: number, secret: string): string | null {
  if (!value || !secret) return null;
  const [id, issued, given, extra] = value.split(".");
  if (extra !== undefined || !given || !UUID_RE.test(id) || !/^\d{1,12}$/.test(issued ?? "")) return null;
  const expected = Buffer.from(signature(`${id}.${issued}`, secret));
  const actual = Buffer.from(given);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  const age = nowSec - Number(issued);
  return age >= -60 && age < GUEST_MAX_AGE_SEC ? id : null;
}
