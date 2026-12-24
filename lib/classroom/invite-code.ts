// lib/classroom/invite-code.ts
// Kode gabung kelas: acak, tanpa huruf yang mirip, dan hanya digest-nya yang disimpan.
import { createHmac, randomInt } from "node:crypto";

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;
const MIN_SECRET_LENGTH = 16;

export function createInviteCode(): string {
  return Array.from({ length: CODE_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

export function normalizeInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function digestInviteCode(
  code: string,
  secret: string | undefined = process.env.CLASS_INVITE_SECRET
): string {
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error("CLASS_INVITE_SECRET belum diatur (minimal 16 karakter).");
  }
  return createHmac("sha256", secret).update(normalizeInviteCode(code)).digest("hex");
}
