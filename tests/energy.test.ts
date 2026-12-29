import assert from "node:assert/strict";
import test from "node:test";
import { energyDay } from "../lib/energy-day.ts";

test("energi penuh lagi tepat tengah malam WIB", () => {
  const before = energyDay(new Date("2026-12-29T16:59:00Z"));
  const after = energyDay(new Date("2026-12-29T17:00:00Z"));
  assert.equal(before.start.toISOString(), "2026-12-28T17:00:00.000Z");
  assert.equal(before.minutesLeft, 1);
  assert.equal(after.start.toISOString(), "2026-12-29T17:00:00.000Z");
  assert.equal(after.minutesLeft, 1440);
});
