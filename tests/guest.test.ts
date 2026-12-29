import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { GUEST_MAX_AGE_SEC, guestEmail, isGuestEmail, openGuest, sealGuest } from "../lib/guest/rules.ts";

const ID = "90000000-0000-4000-8000-000000000001";
const NOW = 1_800_000_000;
const SECRET = "rahasia-uji-tamu";

test("cookie tamu ditolak kalau diubah, kedaluwarsa, atau kuncinya beda", () => {
  const cookie = sealGuest(ID, NOW, SECRET);
  assert.equal(openGuest(cookie, NOW + 60, SECRET), ID);
  assert.equal(openGuest(cookie, NOW + GUEST_MAX_AGE_SEC, SECRET), null);
  assert.equal(openGuest(cookie, NOW, "kunci-lain"), null);
  assert.equal(openGuest(cookie, NOW, ""), null);
  assert.equal(openGuest(cookie.replace("90000000", "90000001"), NOW, SECRET), null);
  assert.equal(openGuest(cookie.replace(String(NOW), String(NOW + 5)), NOW, SECRET), null);
  for (const broken of [undefined, "", ID, `${ID}.${NOW}`, `${cookie}.x`]) assert.equal(openGuest(broken, NOW, SECRET), null);
});

test("alamat tamu dikenali supaya tidak bisa dipakai mendaftar", () => {
  assert.equal(isGuestEmail(guestEmail(ID)), true);
  assert.equal(isGuestEmail(" Siapa@TAMU.eduhub.invalid "), true);
  assert.equal(isGuestEmail("nara@eduhub.id"), false);
  assert.match(readFileSync("app/api/auth/register/route.ts", "utf8"), /isGuestEmail\(email\)/);
});

function routes(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? routes(path) : entry.name === "route.ts" ? [path.replaceAll("\\", "/")] : [];
  });
}

// Menambah rute ke daftar ini berarti sengaja membukanya untuk orang tanpa akun.
test("hanya rute belajar yang terbuka untuk tamu", () => {
  const open = routes("app/api").filter((path) => /withLearner|readLearner|readOrStartLearner/.test(readFileSync(path, "utf8")));
  assert.deepEqual(open.sort(), [
    "app/api/activities/[id]/check/route.ts",
    "app/api/activities/[id]/route.ts",
    "app/api/activities/[id]/submit/route.ts",
    "app/api/adventures/[id]/activate/route.ts",
    "app/api/adventures/[id]/draft/route.ts",
    "app/api/adventures/generate/route.ts",
    "app/api/adventures/route.ts",
    "app/api/exams/[id]/retake/route.ts",
    "app/api/exams/[id]/submit/route.ts",
    "app/api/generate-questions/route.ts",
    "app/api/generations/[id]/advance/route.ts",
    "app/api/generations/[id]/cancel/route.ts",
    "app/api/generations/[id]/retry/route.ts",
    "app/api/generations/[id]/route.ts",
    "app/api/issues/route.ts",
    "app/api/learning-contexts/[id]/map/route.ts",
    "app/api/learning-contexts/[id]/recovery/route.ts",
    "app/api/learning-contexts/[id]/sessions/route.ts",
    "app/api/learning-contexts/route.ts",
    "app/api/me/energy/route.ts",
    "app/api/me/profile/route.ts",
    "app/api/me/rewards/route.ts",
  ]);
  assert.match(readFileSync("app/api/adventures/[id]/draft/route.ts", "utf8"), /PATCH = withUser</);
});
