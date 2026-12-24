import test from "node:test";
import assert from "node:assert/strict";
import { deviceLabel, INTERNAL_SOURCE, isBot, maskEmail, pageLabel, sourceLabel, visitorHash } from "../lib/traffic/rules.ts";
import { isGoogleLoginConfigured } from "../lib/feature-flags.ts";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0 Safari/537.36";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36";

test("nama halaman tidak pernah memuat ID atau isi alamat", () => {
  assert.equal(pageLabel("/learn/adventures/55555555-5555-4555-8555-555555555555"), "Peta petualangan");
  assert.equal(pageLabel("/learn/adventures/abc/play/def"), "Latihan");
  assert.equal(pageLabel("/learn/subjects/ipa"), "Bab");
  assert.equal(pageLabel("/exam/start"), "UjianKu klasik");
  assert.equal(pageLabel("/nama@contoh.id"), "Lainnya");
});

test("asal kunjungan dikenali dan alamat tiruan tidak ikut", () => {
  const from = (referrer: string, agent = CHROME) => sourceLabel(referrer, "eduhub.id", agent);
  assert.equal(from(""), "Langsung");
  assert.equal(from("https://eduhub.id/login"), INTERNAL_SOURCE);
  assert.equal(from("https://accounts.google.com/"), INTERNAL_SOURCE);
  assert.equal(from("https://www.google.co.id/"), "Google");
  assert.equal(from("https://l.instagram.com/?u=x"), "Instagram");
  assert.equal(from("", `${ANDROID} Instagram 350.0`), "Instagram");
  assert.equal(from("https://notinstagram.com/"), "Situs lain");
});

test("perangkat dan bot", () => {
  assert.equal(deviceLabel(CHROME), "Laptop");
  assert.equal(deviceLabel(ANDROID), "HP");
  assert.equal(deviceLabel("Mozilla/5.0 (Linux; Android 14; SM-X710) Chrome/143.0 Safari/537.36"), "Tablet");
  assert.equal(isBot("Googlebot/2.1"), true);
  assert.equal(isBot(""), true);
  assert.equal(isBot(ANDROID), false);
});

test("sidik pengunjung berganti tiap hari dan tidak memuat IP", () => {
  const today = visitorHash("2026-12-24", "10.0.0.7", CHROME, "rahasia");
  assert.equal(today, visitorHash("2026-12-24", "10.0.0.7", CHROME, "rahasia"));
  assert.notEqual(today, visitorHash("2026-12-25", "10.0.0.7", CHROME, "rahasia"));
  assert.match(today, /^[0-9a-f]{32}$/);
});

test("email disamarkan dan Google butuh kedua kuncinya", () => {
  assert.equal(maskEmail("alya.putri@contoh.id"), "al***@contoh.id");
  assert.equal(isGoogleLoginConfigured({ AUTH_GOOGLE_ID: "x" }), false);
  assert.equal(isGoogleLoginConfigured({ AUTH_GOOGLE_ID: "x", AUTH_GOOGLE_SECRET: "y" }), true);
});
