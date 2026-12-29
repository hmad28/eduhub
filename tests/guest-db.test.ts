// Memindahkan dan menghapus progres tamu di database uji PGlite, tanpa menyentuh database bersama.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { register } from "node:module";
import { resolve } from "node:path";
import test from "node:test";
import type { DraftItemDTO, PublicActivityItem, SubmittedAnswerDTO } from "../types/eduhub.ts";

process.env.Z6_PGLITE_SHIM = "1";
register("./helpers/register.mjs", import.meta.url);
await new Promise((done) => setImmediate(done));

const DB_URL = "pglite://memory/tamu";
const { neon } = await import("@neondatabase/serverless");
const { fakeGenerator } = await import("../lib/ai/fake.ts");

const id = (n: number) => `91000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [NARA, BIMA, GUEST, GUEST_2, OLD] = [1, 2, 3, 4, 5].map(id);

function rightAnswer(item: PublicActivityItem, draft: DraftItemDTO): SubmittedAnswerDTO {
  if (draft.kind === "mcq") return { itemId: item.id, optionId: draft.correctOptionId };
  if (draft.kind === "true_false") return { itemId: item.id, value: draft.correct };
  return { itemId: item.id, pairs: draft.pairs };
}

test("progres tamu pindah utuh ke akun, dan yang tidak disimpan terhapus bersih", async () => {
  process.env.DATABASE_URL = DB_URL;
  const client = neon(DB_URL);
  const dir = resolve("lib/db/migrations");
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".sql")).sort()) {
    for (const part of readFileSync(resolve(dir, file), "utf8").split(/;(?=\s*(?:\r?\n|$))/)) {
      const statement = part.replace(/^\s*--.*$/gm, "").trim();
      if (statement) await client.query(statement);
    }
  }
  const rows = async (text: string, params: unknown[] = []) => ((await client.query(text, params)) as unknown as { rows: Record<string, unknown>[] }).rows;
  const { guestEmail } = await import("../lib/guest/rules.ts");
  const guest = await import("../lib/guest/data.ts");
  const generation = await import("../lib/adventure/generation.ts");
  const runner = await import("../lib/jobs/runner.ts");
  const draft = await import("../lib/adventure/draft.ts");
  const contexts = await import("../lib/adventure/contexts.ts");
  const sessions = await import("../lib/assessment/sessions.ts");
  const profile = await import("../lib/progression/profile.ts");
  const leaderboard = await import("../lib/progression/leaderboard.ts");
  const people = await import("../lib/traffic/people.ts");
  const { DAILY_XP_CAP, DEFAULT_TIMEZONE, localDayForInstant } = await import("../lib/progression/rewards.ts");
  const today = localDayForInstant(new Date(), DEFAULT_TIMEZONE);

  for (const [userId, email] of [[NARA, "nara@eduhub.test"], [BIMA, "bima@eduhub.test"], [GUEST, guestEmail(GUEST)], [GUEST_2, guestEmail(GUEST_2)]]) {
    await client.query("insert into users (id, email) values ($1, $2)", [userId, email]);
  }
  await client.query("insert into users (id, email, created_at) values ($1, $2, now() - interval '9 days')", [OLD, guestEmail(OLD)]);

  /** Bikin petualangan, main satu pos, dan kerjakan satu ujian. */
  async function study(userId: string) {
    await profile.patchLearnerProfile(userId, { educationLevel: "SMP", grade: 8 });
    const input = { source: { kind: "topic" as const, topic: "Siklus air" }, educationLevel: "SMP" as const, grade: 8, language: "id" as const, difficulty: "beginner" as const, theme: "sky" as const, topicCount: 3 as const, requestId: `uji-tamu-${userId}` };
    const { inputHash } = await generation.findExistingJob(userId, input);
    const job = await generation.createGenerationJob(userId, input, inputHash);
    for (let step = 0; step < 20; step += 1) {
      await runner.advanceJob(job.jobId, fakeGenerator);
      if ((await generation.getJobStatus(userId, job.jobId)).state === "ready") break;
    }
    const status = await generation.getJobStatus(userId, job.jobId);
    assert.equal(status.state, "ready");
    const made = await draft.getDraft(userId, status.resultAdventureId!);
    const { contextId } = await draft.activateAdventure(userId, made.adventureId, { versionId: made.versionId, expectedRevision: made.revisionNo });
    const node = (await contexts.getJourneyMap(contextId)).nodes.find((item) => item.kind === "PRACTICE")!;
    const sessionId = await sessions.startSession(userId, contextId, { nodeId: node.nodeId, requestId: `main-${userId}` });
    const session = await sessions.getSession(sessionId, userId);
    const answers = session.items.map((item) => rightAnswer(item, made.items.find((entry) => entry.id === item.id)!));
    const result = await sessions.submitSession(sessionId, userId, answers);
    assert.ok(result.xpAwarded > 0);
    const [exam] = await rows("insert into exams (user_id, jenjang, kelas, semester, mata_pelajaran, soal_pg, soal_essay) values ($1, 'SMP', 8, 1, 'IPA', '[]', '[]') returning id", [userId]);
    await client.query("insert into exam_results (exam_id, user_id, jawaban_pg, jawaban_essay, nilai_pg, nilai_essay, nilai_total, benar_pg, salah_pg, status) values ($1, $2, '{}', '{}', 80, 80, 80, 8, 2, 'LULUS')", [exam.id, userId]);
    return { contextId, node, xp: result.xpAwarded };
  }
  const xpOf = async (userId: string) => Number((await rows("select coalesce(sum(amount), 0)::int as n from xp_ledger where user_id = $1", [userId]))[0].n);

  const played = await study(GUEST);
  assert.deepEqual(await guest.getGuestSummary(GUEST), { adventures: 1, exams: 1, xp: played.xp });

  // Tamu tidak ikut peringkat dan tidak dihitung sebagai murid.
  assert.deepEqual((await leaderboard.getLeaderboard(NARA, "all")).top, []);
  assert.equal((await people.getPeople(today, today)).people.students, 2);

  assert.equal(await guest.claimGuest(GUEST, NARA, "uji"), true);
  assert.equal(await guest.claimGuest(GUEST, BIMA, "uji"), false, "progres yang sama tidak bisa diambil dua kali");
  assert.equal(await xpOf(NARA), played.xp);
  assert.deepEqual(await profile.getLearnerProfile(NARA), { educationLevel: "SMP", grade: 8, leaderboardVisible: true });
  const [mine] = await contexts.listLearningContexts(NARA);
  assert.equal(mine.contextId, played.contextId);
  assert.equal(mine.completedNodes, 1);
  assert.equal((await leaderboard.getLeaderboard(NARA, "all")).me?.xp, played.xp);
  assert.equal((await rows("select count(*)::int as n from users where id = $1", [GUEST]))[0].n, 0);
  assert.equal((await rows("select count(*)::int as n from exam_results where user_id = $1", [NARA]))[0].n, 1);

  // Mengulang pos yang sama setelah pindah tidak memberi XP lagi.
  const again = await sessions.startSession(NARA, played.contextId, { nodeId: played.node.nodeId, requestId: "ulang-nara-1" });
  const repeated = await sessions.getSession(again, NARA);
  const items = (await draft.getDraft(NARA, mine.adventureId)).items;
  assert.equal((await sessions.submitSession(again, NARA, repeated.items.map((item) => rightAnswer(item, items.find((entry) => entry.id === item.id)!)))).xpAwarded, 0);

  // Akun yang batas hariannya sudah penuh tetap dapat petualangannya, tapi bukan XP-nya. Kelas lamanya tidak ditimpa.
  await client.query("insert into xp_ledger (user_id, event_key, amount, local_day) values ($1, 'penuh', $2, $3)", [BIMA, DAILY_XP_CAP, today]);
  await profile.patchLearnerProfile(BIMA, { educationLevel: "SD", grade: 5 });
  await study(GUEST_2);
  assert.equal(await guest.claimGuest(GUEST_2, BIMA, "uji"), true);
  assert.equal(await xpOf(BIMA), DAILY_XP_CAP);
  assert.equal((await profile.getLearnerProfile(BIMA)).grade, 5);
  assert.equal((await contexts.listLearningContexts(BIMA)).length, 1);

  // Tamu lama terhapus beserta isinya, akun biasa tidak tersentuh.
  await study(OLD);
  assert.equal(await guest.deleteExpiredGuests(), 1);
  assert.equal((await rows("select count(*)::int as n from adventures where owner_id = $1", [OLD]))[0].n, 0);
  assert.equal((await rows("select count(*)::int as n from adventures"))[0].n, 2);
  await guest.deleteGuest(NARA);
  assert.equal((await rows("select count(*)::int as n from users"))[0].n, 2, "akun sungguhan tidak bisa dihapus lewat jalur tamu");
});

test("energi berkurang per pemakaian, tidak bisa minus, dan balik kalau AI gagal", async () => {
  const energy = await import("../lib/energy.ts");
  const generation = await import("../lib/adventure/generation.ts");
  const runner = await import("../lib/jobs/runner.ts");
  const owner = { userId: BIMA, isGuest: false };
  const leftOf = async (now?: Date) => (await energy.getEnergy(owner, now)).left;
  assert.equal(await leftOf(), 5);

  // Sepuluh permintaan sekaligus cuma boleh memakai lima.
  const tries = await Promise.allSettled(Array.from({ length: 10 }, () => energy.spendEnergy(owner)));
  assert.equal(tries.filter((item) => item.status === "fulfilled").length, 5);
  assert.equal(await leftOf(), 0);
  assert.equal(await leftOf(new Date(Date.now() + 86_400_000)), 5, "besok penuh lagi");
  assert.equal((await energy.getEnergy({ userId: OLD, isGuest: true })).max, 2);

  const input = { source: { kind: "topic" as const, topic: "Gagal" }, educationLevel: "SD" as const, grade: 5, language: "id" as const, difficulty: "beginner" as const, theme: "sky" as const, requestId: "uji-energi-1" };
  const { inputHash } = await generation.findExistingJob(BIMA, input);
  const job = await generation.createGenerationJob(BIMA, input, inputHash);
  const broken = async () => {
    throw new Error("AI mati");
  };
  for (let step = 0; step < 12; step += 1) {
    await (neon(DB_URL)).query("update generation_jobs set next_run_at = now() where id = $1", [job.jobId]);
    await runner.advanceJob(job.jobId, broken as never);
  }
  assert.equal((await generation.getJobStatus(BIMA, job.jobId)).state, "failed");
  assert.equal(await leftOf(), 1, "tepat satu energi yang balik");
});
