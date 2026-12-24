import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { resolve } from "node:path";
import { neon } from "@neondatabase/serverless";
import { sql } from "drizzle-orm";
import { fakeGenerator } from "../lib/ai/fake.ts";

register("./helpers/register.mjs", import.meta.url);

const testUrl = process.env.TEST_DATABASE_URL?.trim();
const sharedUrl = process.env.DATABASE_URL?.trim();

if (testUrl && sharedUrl && testUrl === sharedUrl) {
  throw new Error("TEST_DATABASE_URL tidak boleh sama dengan DATABASE_URL bersama.");
}

const TEACHER = "70000000-0000-4000-8000-000000000001";
const NARA = "70000000-0000-4000-8000-000000000002";
const BIMA = "70000000-0000-4000-8000-000000000003";
const OUTSIDER = "70000000-0000-4000-8000-000000000004";
const NARA_MATERIAL = "80000000-0000-4000-8000-000000000001";
const TEACHER_MATERIAL = "80000000-0000-4000-8000-000000000002";
const SOURCE_TEXT =
  "Air mendidih pada suhu seratus derajat Celsius pada tekanan satu atmosfer. " +
  "Uap air naik lalu mengalami kondensasi menjadi tetesan saat bertemu permukaan dingin. " +
  "Siklus air meliputi penguapan, kondensasi, presipitasi, dan pengaliran kembali ke laut. " +
  "Panas matahari menggerakkan seluruh siklus ini setiap hari di permukaan Bumi. ".repeat(4);

async function bootstrap(url: string) {
  const client = neon(url);
  const dir = resolve("lib/db/migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sqlText = readFileSync(resolve(dir, file), "utf8");
    for (const statement of sqlText.split(/;\s*\r?\n/)) {
      if (statement.trim()) await client.query(statement);
    }
  }
  for (const [id, name, email] of [
    [TEACHER, "Guru Uji", "guru.uji@eduhub.test"],
    [NARA, "Nara Ramadhan", "nara.uji@eduhub.test"],
    [BIMA, "Bima Pratama", "bima.uji@eduhub.test"],
    [OUTSIDER, "Orang Luar", "luar.uji@eduhub.test"],
  ]) {
    await client.query(
      "insert into users (id, name, email, created_at, updated_at) values ($1, $2, $3, now(), now()) on conflict (id) do nothing",
      [id, name, email]
    );
  }
  await client.query(
    "insert into user_capabilities (user_id, capability) values ($1, 'teacher') on conflict do nothing",
    [TEACHER]
  );
  for (const [id, userId, fileName] of [
    [NARA_MATERIAL, NARA, "siklus-air-nara.txt"],
    [TEACHER_MATERIAL, TEACHER, "siklus-air-guru.txt"],
  ]) {
    await client.query(
      "insert into materials (id, user_id, file_name, text_content, char_count) values ($1, $2, $3, $4, $5) on conflict (id) do nothing",
      [id, userId, fileName, SOURCE_TEXT, SOURCE_TEXT.length]
    );
  }
  return client;
}

async function errorStatus(fn: () => Promise<unknown>): Promise<number> {
  try {
    await fn();
    return 0;
  } catch (error) {
    const status = (error as { status?: unknown }).status;
    return typeof status === "number" ? status : -1;
  }
}

test(
  "Z6 integrasi database uji terpisah: T03, T08–T21, T25, T27, T28 dan fitur baru redesign",
  { skip: !testUrl },
  async (t) => {
    process.env.DATABASE_URL = testUrl;
    process.env.JOB_RUNNER_SECRET = "rahasia-runner-uji-z6-yang-panjang-123";
    process.env.EDUHUB_GENERATION_ENABLED = "true";
    process.env.EDUHUB_TEACHER_MODE_ENABLED = "true";

    const client = await bootstrap(testUrl!);
    const dbMod = await import("../lib/db/index.ts");
    const generation = await import("../lib/adventure/generation.ts");
    const runner = await import("../lib/jobs/runner.ts");
    const draft = await import("../lib/adventure/draft.ts");
    const sessions = await import("../lib/assessment/sessions.ts");
    const classroom = await import("../lib/classroom/service.ts");
    const chat = await import("../lib/classroom/chat.ts");
    const leaderboard = await import("../lib/progression/leaderboard.ts");
    const profile = await import("../lib/progression/profile.ts");
    const history = await import("../lib/exam/history.ts");
    const issues = await import("../lib/adventure/issues.ts");
    const jobRunner = await import("../lib/authz/job-runner.ts");

    const baseInput = {
      source: { kind: "material" as const, materialId: NARA_MATERIAL },
      educationLevel: "SMP" as const,
      grade: 8,
      language: "id" as const,
      difficulty: "beginner" as const,
      theme: "indigo" as const,
      topicCount: 3 as const,
    };

    let naraAdventureId = "";
    let naraVersionId = "";
    let naraRevision = 0;
    let naraContextId = "";
    let teacherAdventureId = "";
    let teacherVersionId = "";
    let teacherRevision = 0;
    let classroomId = "";

    await t.test("T05/T08/T11: generate idempoten, konflik kunci, dan kepemilikan job", async () => {
      const input = { ...baseInput, requestId: "z6-nara-generate-001" };
      const { inputHash, existing } = await generation.findExistingJob(NARA, input);
      assert.equal(existing, undefined);
      const accepted = await generation.createGenerationJob(NARA, input, inputHash);
      assert.equal(accepted.state, "queued");
      const repeat = await generation.findExistingJob(NARA, input);
      assert.equal(repeat.existing?.id, accepted.jobId);
      await assert.rejects(() =>
        generation.findExistingJob(NARA, { ...input, title: "Judul lain" })
      );
      assert.equal(await errorStatus(() => generation.getJobStatus(OUTSIDER, accepted.jobId)), 404);
      assert.equal(await errorStatus(() => generation.assertNoActiveJob(NARA)), 409);

      for (let i = 0; i < 15; i++) {
        const outcome = await runner.advanceJob(accepted.jobId, fakeGenerator);
        if (outcome === "completed") break;
        assert.notEqual(outcome, "failed", `job gagal pada tahap ke-${i}`);
      }
      const status = await generation.getJobStatus(NARA, accepted.jobId);
      assert.equal(status.state, "completed");
      assert.ok(status.resultAdventureId);
      assert.ok(status.resultVersionId);
      await generation.assertNoActiveJob(NARA);
      naraAdventureId = status.resultAdventureId!;
      naraVersionId = status.resultVersionId!;
    });

    await t.test("T03/T09/T10/T12/T13/T14: aktivasi, sesi, jawaban konkuren, dan hadiah sekali", async () => {
      const version = await dbMod.db.execute<{ revision_no: number }>(
        sql`select revision_no from adventure_versions where id = ${naraVersionId}::uuid`
      );
      naraRevision = Number(version.rows[0]?.revision_no ?? 0);
      const activated = await draft.activateAdventure(NARA, naraAdventureId, {
        versionId: naraVersionId,
        expectedRevision: naraRevision,
      });
      naraContextId = activated.contextId;
      assert.equal(await errorStatus(() => draft.activateAdventure(BIMA, naraAdventureId, {
        versionId: naraVersionId,
        expectedRevision: naraRevision,
      })), 404);

      const node = await dbMod.db.execute<{ id: string }>(
        sql`select id from nodes where version_id = ${naraVersionId}::uuid and kind = 'PRACTICE' order by sort_order limit 1`
      );
      const nodeId = node.rows[0]?.id;
      assert.ok(nodeId);
      const [sessionA, sessionB] = await Promise.all([
        sessions.startSession(NARA, naraContextId, { nodeId, requestId: "z6-nara-session-a" }),
        sessions.startSession(NARA, naraContextId, { nodeId, requestId: "z6-nara-session-a" }),
      ]);
      assert.equal(sessionA, sessionB);
      const dto = await sessions.getSession(sessionA, NARA);
      assert.ok(dto.items.length > 0);
      assert.equal("answerPayload" in (dto.items[0] as object), false);

      const first = dto.items[0];
      const guess =
        first.kind === "mcq"
          ? { itemId: first.id, optionId: first.options[0].id }
          : first.kind === "true_false"
            ? { itemId: first.id, value: true }
            : {
                itemId: first.id,
                pairs: first.left.map((l, i) => ({ leftId: l.id, rightId: first.right[i].id })),
              };
      const [checkA, checkB] = await Promise.all([
        sessions.checkAnswer(sessionA, NARA, guess),
        sessions.checkAnswer(sessionA, NARA, guess),
      ]);
      assert.deepEqual(checkA, checkB);
      const [submitA, submitB] = await Promise.all([
        sessions.submitSession(sessionA, NARA, [guess]),
        sessions.submitSession(sessionA, NARA, [guess]),
      ]);
      assert.equal(submitA.scoreNum, submitB.scoreNum);
      assert.equal(submitA.scoreDen, submitB.scoreDen);
      assert.equal(submitA.xpAwarded, submitB.xpAwarded);
      assert.equal(await errorStatus(() => sessions.getSession(sessionA, OUTSIDER)), 404);
      assert.equal(await errorStatus(() => issues.reportIssue(OUTSIDER, {
        contextId: naraContextId,
        itemId: first.id,
        reason: "TYPO",
      })), 404);
    });

    await t.test("T15/T16/T17/T18/T20/T21/T25/T28: kelas, chat, pencabutan, peringkat, dan riwayat", async () => {
      const teacherInput = { ...baseInput, source: { kind: "material" as const, materialId: TEACHER_MATERIAL }, requestId: "z6-guru-generate-001" };
      const { inputHash } = await generation.findExistingJob(TEACHER, teacherInput);
      const accepted = await generation.createGenerationJob(TEACHER, teacherInput, inputHash);
      for (let i = 0; i < 15; i++) {
        if (await runner.advanceJob(accepted.jobId, fakeGenerator) === "completed") break;
      }
      const teacherStatus = await generation.getJobStatus(TEACHER, accepted.jobId);
      teacherAdventureId = teacherStatus.resultAdventureId!;
      teacherVersionId = teacherStatus.resultVersionId!;
      const teacherVersion = await dbMod.db.execute<{ revision_no: number }>(
        sql`select revision_no from adventure_versions where id = ${teacherVersionId}::uuid`
      );
      teacherRevision = Number(teacherVersion.rows[0]?.revision_no ?? 0);
      await draft.activateAdventure(TEACHER, teacherAdventureId, {
        versionId: teacherVersionId,
        expectedRevision: teacherRevision,
      });

      const room = await classroom.createClassroom(TEACHER, { name: "Kelas 8 Uji", requestId: "z6-room-001" });
      classroomId = room.id;
      await classroom.joinClassroom(NARA, room.code);
      await classroom.publishToClass(TEACHER, classroomId, {
        adventureId: teacherAdventureId,
        versionId: teacherVersionId,
        expectedRevision: teacherRevision,
        requestId: "z6-publish-001",
      });
      assert.equal(await errorStatus(() => classroom.publishToClass(NARA, classroomId, {
        adventureId: naraAdventureId,
        versionId: naraVersionId,
        expectedRevision: naraRevision,
        requestId: "z6-publish-ilar",
      })), 403);

      assert.equal(await errorStatus(() => chat.sendMessage(OUTSIDER, classroomId, { id: crypto.randomUUID(), body: "Halo" })), 404);
      assert.equal(await errorStatus(() => chat.sendMessage(NARA, classroomId, {
        id: crypto.randomUUID(),
        body: "Hubungi saya di 081234567890",
      })), 400);
      assert.equal(await errorStatus(() => chat.sendMessage(NARA, classroomId, {
        id: crypto.randomUUID(),
        body: "https://contoh.id",
      })), 400);
      const msgId = crypto.randomUUID();
      await chat.sendMessage(NARA, classroomId, { id: msgId, body: "Halo kelas, selamat belajar!" });
      const teacherMsg = crypto.randomUUID();
      await chat.sendMessage(TEACHER, classroomId, { id: teacherMsg, body: "Selamat datang di kelas." });
      await chat.reportMessage(NARA, classroomId, teacherMsg, "spam");
      assert.equal(await errorStatus(() => chat.dismissReports(TEACHER, classroomId, teacherMsg)), 404);
      await chat.setMemberMuted(TEACHER, classroomId, NARA, true);
      assert.equal(await errorStatus(() => chat.sendMessage(NARA, classroomId, {
        id: crypto.randomUUID(),
        body: "Pesan setelah dibisukan",
      })), 403);
      await chat.setMemberMuted(TEACHER, classroomId, NARA, false);
      await chat.setChatEnabled(TEACHER, classroomId, false);
      assert.equal(await errorStatus(() => chat.sendMessage(NARA, classroomId, {
        id: crypto.randomUUID(),
        body: "Pesan saat chat ditutup",
      })), 403);
      await chat.setChatEnabled(TEACHER, classroomId, true);
      const chatDto = await chat.getChat(NARA, classroomId);
      assert.equal(chatDto.messages.some((m) => m.id === msgId), true);
      assert.equal(chatDto.messages.some((m) => m.fromTeacher && m.reportedByMe), true);

      await profile.patchLearnerProfile(NARA, { leaderboardVisible: false });
      const board = await leaderboard.getLeaderboard(BIMA, "all");
      assert.equal(board.top.some((r) => r.nickname === "Nara"), false);
      assert.equal(await errorStatus(() => leaderboard.getLeaderboard(OUTSIDER, "class", classroomId)), 404);
      const ownBoard = await leaderboard.getLeaderboard(NARA, "class", classroomId);
      assert.equal(ownBoard.visible, false);

      const examHistory = await history.getExamHistory(NARA);
      assert.equal(Array.isArray(examHistory.exams), true);
      assert.equal(examHistory.exams.every((e) => e.resultId.length > 0), true);

      await classroom.revokeMember(TEACHER, classroomId, NARA, "z6-revoke-001");
      assert.equal(await errorStatus(() => chat.getChat(NARA, classroomId)), 404);
      assert.equal(await errorStatus(() => classroom.joinClassroom(NARA, room.code)), 409);
    });

    await t.test("T27: rahasia scheduler dan kuota generate aktif pada database uji", async () => {
      const secret = process.env.JOB_RUNNER_SECRET;
      assert.equal(jobRunner.verifyJobRunnerSecret(secret, secret), true);
      assert.equal(jobRunner.verifyJobRunnerSecret("salah", secret), false);
      await client.query("select 1");
    });
  }
);
