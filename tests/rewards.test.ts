import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildRewardsSummary,
  computeStreak,
  diffIsoDays,
  isValidIanaTimezone,
  localDayForInstant,
  normalizeTimezone,
  shiftIsoDay,
} from "../lib/progression/rewards.ts";

test("validates IANA timezone and normalizes unknown values", () => {
  assert.equal(isValidIanaTimezone("Asia/Jakarta"), true);
  assert.equal(isValidIanaTimezone("UTC"), true);
  assert.equal(isValidIanaTimezone("Mars/Olympus"), false);
  assert.equal(isValidIanaTimezone(""), false);
  assert.equal(normalizeTimezone("Asia/Jakarta"), "Asia/Jakarta");
  assert.equal(normalizeTimezone("Not/AZone"), "Asia/Jakarta");
  assert.equal(normalizeTimezone(undefined), "Asia/Jakarta");
});

test("computes local day for an instant in timezone", () => {
  // 2026-01-01T17:30:00Z is 2026-01-02 00:30 in Asia/Jakarta (UTC+7)
  const instant = new Date("2026-01-01T17:30:00Z");
  assert.equal(localDayForInstant(instant, "Asia/Jakarta"), "2026-01-02");
  assert.equal(localDayForInstant(instant, "UTC"), "2026-01-01");
});

test("shifts and diffs ISO days deterministically", () => {
  assert.equal(shiftIsoDay("2026-03-01", -1), "2026-02-28");
  assert.equal(shiftIsoDay("2026-03-01", 1), "2026-03-02");
  assert.equal(diffIsoDays("2026-03-02", "2026-02-28"), 2);
  assert.equal(Number.isNaN(diffIsoDays("bad", "2026-02-28")), true);
});

test("computes current and longest streak with activeToday", () => {
  const today = "2026-05-10";
  const days = ["2026-05-10", "2026-05-09", "2026-05-08", "2026-05-05", "2026-05-04"];
  const r = computeStreak(days, today);
  assert.equal(r.activeToday, true);
  assert.equal(r.currentStreakDays, 3);
  assert.equal(r.longestStreakDays, 3);
});

test("keeps streak alive through yesterday when not active today", () => {
  const today = "2026-05-10";
  const days = ["2026-05-09", "2026-05-08", "2026-05-01"];
  const r = computeStreak(days, today);
  assert.equal(r.activeToday, false);
  assert.equal(r.currentStreakDays, 2);
  assert.equal(r.longestStreakDays, 2);
});

test("returns zero current streak when last activity is older than yesterday", () => {
  const today = "2026-05-10";
  const days = ["2026-05-07", "2026-05-06", "2026-05-05"];
  const r = computeStreak(days, today);
  assert.equal(r.activeToday, false);
  assert.equal(r.currentStreakDays, 0);
  assert.equal(r.longestStreakDays, 3);
});

test("dedupes day strings and ignores invalid entries", () => {
  const today = "2026-05-10";
  const days = ["2026-05-10", "2026-05-10", "bad", "2026-05-09"];
  const r = computeStreak(days, today);
  assert.equal(r.currentStreakDays, 2);
  assert.equal(r.longestStreakDays, 2);
});

test("buildRewardsSummary computes totals and shapes recent entries", () => {
  const now = new Date("2026-05-10T03:00:00Z"); // 2026-05-10 in Jakarta
  const summary = buildRewardsSummary({
    totalXp: 35,
    learningDayStringsDesc: ["2026-05-10", "2026-05-09"],
    recentEntries: [
      {
        id: "xp1",
        eventKey: "user:u:context:c:node:n:first_completion",
        amount: 10,
        localDay: "2026-05-10",
        createdAt: new Date("2026-05-10T02:00:00Z"),
      },
    ],
    timezone: "Asia/Jakarta",
    now,
  });
  assert.equal(summary.totalXp, 35);
  assert.equal(summary.currentStreakDays, 2);
  assert.equal(summary.longestStreakDays, 2);
  assert.equal(summary.activeToday, true);
  assert.equal(summary.timezone, "Asia/Jakarta");
  assert.equal(summary.recentEntries.length, 1);
  assert.equal(summary.recentEntries[0]?.localDay, "2026-05-10");
  assert.match(summary.recentEntries[0]?.createdAt ?? "", /^\d{4}-\d{2}-\d{2}T/);
});

test("buildRewardsSummary falls back to default timezone for invalid input", () => {
  const summary = buildRewardsSummary({
    totalXp: -5,
    learningDayStringsDesc: [],
    recentEntries: [],
    timezone: "Bad/Zone",
    now: new Date("2026-05-10T03:00:00Z"),
  });
  assert.equal(summary.totalXp, 0);
  assert.equal(summary.timezone, "Asia/Jakarta");
  assert.equal(summary.currentStreakDays, 0);
});
