import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { resolve } from "node:path";

const testUrl = process.env.TEST_DATABASE_URL?.trim() || "pglite://memory/z8";
const sharedUrl = process.env.DATABASE_URL?.trim();

if (testUrl && sharedUrl && testUrl === sharedUrl) {
  throw new Error("TEST_DATABASE_URL tidak boleh sama dengan DATABASE_URL bersama.");
}

process.env.Z6_PGLITE_SHIM = testUrl.startsWith("pglite://") ? "1" : "0";
register("./helpers/register.mjs", import.meta.url);
await new Promise((done) => setImmediate(done));

const { neon } = await import("@neondatabase/serverless");
const { NextRequest } = await import("next/server.js");
const { sql } = await import("drizzle-orm");
const { fakeGenerator } = await import("../lib/ai/fake.ts");
const { ProviderError } = await import("../lib/ai/provider.ts");

const TEACHER = "91000000-0000-4000-8000-000000000001";
const NARA = "91000000-0000-4000-8000-000000000002";
const BIMA = "91000000-0000-4000-8000-000000000003";
const CLASSROOM = "92000000-0000-4000-8000-000000000001";
const SNAPSHOT = "93000000-0000-4000-8000-000000000001";
const SECRET = "z8-runner-secret-minimal-16-chars";

const SEGMENTS = [
  {
    id: "S1",
    label: "S1",
    text: "Ekosistem terdiri dari komponen biotik seperti tumbuhan dan hewan serta komponen abiotik seperti cahaya, air, dan tanah.",
  },
  {
    id: "S2",
    label: "S2",
    text: "Tumbuhan hijau berperan sebagai produsen yang membuat makanan sendiri melalui fotosintesis dengan cahaya matahari dan air.",
  },
];

async function bootstrap(url: string) {
  const client = neon(url);
  const dir = resolve("lib/db/migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sqlText = readFileSync(resolve(dir, file), "utf8");
    for (const part of sqlText.split(/;(?=\s*(?:\r?\n|$))/)) {
      const statement = part.replace(/^\s*--.*$/gm, "").trim();
      if (statement) await client.query(statement);
    }
  }
  for (const [id, name, email] of [
    [TEACHER, "Guru Z8", "guru.z8@eduhub.test"],
    [NARA, "Nara Z8", "nara.z8@eduhub.test"],
    [BIMA, "Bima Z8", "bima.z8@eduhub.test"],
  ]) {
    await client.query(
      "insert into users (id, name, email, created_at, updated_at) values ($1, $2, $3, now(), now()) on conflict do nothing",
      [id, name, email]
    );
  }
  await client.query(
    "insert into user_capabilities (user_id, capability) values ($1, 'teacher') on conflict do nothing",
    [TEACHER]
  );
  await client.query(
    "insert into classrooms (id, owner_id, name, description, chat_enabled, created_at) values ($1, $2, 'Kelas Z8', 'Uji retensi', true, now()) on conflict do nothing",
    [CLASSROOM, TEACHER]
  );
  for (const [userId, role] of [
    [TEACHER, "owner"],
    [NARA, "student"],
    [BIMA, "student"],
  ]) {
    await client.query(
      "insert into class_memberships (classroom_id, user_id, role, joined_at) values ($1, $2, $3, now()) on conflict do nothing",
      [CLASSROOM, userId, role]
    );
  }
  const fullText = SEGMENTS.map((s) => s.text).join("\n\n");
  await client.query(
    `insert into source_snapshots (id, owner_id, kind, title, text, segments, total_chars, used_chars, truncated, hash, created_at)
     values ($1, $2, 'topic', 'Ekosistem Z8', $3, $4::jsonb, $5, $5, false, 'z8-hash', now())
     on conflict do nothing`,
    [SNAPSHOT, NARA, fullText, JSON.stringify(SEGMENTS), fullText.length]
  );
}

test("Z8 penguatan: retensi chat 90 hari, tahan laporan aktif, dan job runner tanpa /advance", async (t) => {
  process.env.DATABASE_URL = testUrl;
  process.env.EDUHUB_GENERATION_ENABLED = "true";
  process.env.JOB_RUNNER_SECRET = SECRET;

  // Blokir semua panggilan jaringan luar agar 0 panggilan Gemini sungguhan terjamin.
  let realGeminiCalls = 0;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (raw.includes("generativelanguage.googleapis.com")) {
      realGeminiCalls += 1;
      throw new Error("Panggilan Gemini sungguhan diblokir saat tes Z8.");
    }
    return origFetch(input, init);
  };
  t.after(() => {
    globalThis.fetch = origFetch;
  });

  await bootstrap(testUrl);

  const dbMod = await import("../lib/db/index.ts");
  const chat = await import("../lib/classroom/chat.ts");
  const runner = await import("../lib/jobs/runner.ts");
  const jobRoute = await import("../app/api/internal/jobs/run/route.ts");

  await t.test("Retensi 90 hari: hapus pesan lama biasa & laporan selesai, tahan <=90 hari & laporan aktif", async () => {
    const now = new Date("2026-12-29T00:00:00.000Z");
    const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString();

    const oldPlain1 = "94000000-0000-4000-8000-000000000001";
    const oldPlain2 = "94000000-0000-4000-8000-000000000002";
    const oldResolved = "94000000-0000-4000-8000-000000000003";
    const oldOpenReport = "94000000-0000-4000-8000-000000000004";
    const oldMixedReport = "94000000-0000-4000-8000-000000000005";
    const boundary90 = "94000000-0000-4000-8000-000000000006";
    const recent89 = "94000000-0000-4000-8000-000000000007";

    const seeds: Array<[string, string, string]> = [
      [oldPlain1, "Pesan lama 120 hari", daysAgo(120)],
      [oldPlain2, "Pesan lama 91 hari", daysAgo(91)],
      [oldResolved, "Pesan lama dengan laporan selesai", daysAgo(105)],
      [oldOpenReport, "Pesan lama laporan masih terbuka", daysAgo(130)],
      [oldMixedReport, "Pesan lama satu selesai satu terbuka", daysAgo(110)],
      [boundary90, "Pesan tepat batas 90 hari", daysAgo(90)],
      [recent89, "Pesan masih baru 89 hari", daysAgo(89)],
    ];

    for (const [id, body, createdAt] of seeds) {
      await dbMod.db.execute(
        sql`insert into class_messages (id, classroom_id, sender_id, body, created_at)
            values (${id}::uuid, ${CLASSROOM}::uuid, ${NARA}::uuid, ${body}, ${createdAt}::timestamptz)`
      );
    }

    // Laporan selesai pada oldResolved (harus ikut terhapus via ON DELETE CASCADE tanpa error FK).
    await dbMod.db.execute(
      sql`insert into class_message_reports (message_id, reporter_id, reason_code, created_at, resolved_at)
          values (${oldResolved}::uuid, ${BIMA}::uuid, 'spam', ${daysAgo(104)}::timestamptz, ${daysAgo(100)}::timestamptz)`
    );
    // Laporan masih aktif pada oldOpenReport (harus DITAHAN).
    await dbMod.db.execute(
      sql`insert into class_message_reports (message_id, reporter_id, reason_code, created_at, resolved_at)
          values (${oldOpenReport}::uuid, ${BIMA}::uuid, 'unsafe', ${daysAgo(129)}::timestamptz, null)`
    );
    // Campuran 1 selesai + 1 aktif pada oldMixedReport (harus DITAHAN sampai semua selesai).
    await dbMod.db.execute(
      sql`insert into class_message_reports (message_id, reporter_id, reason_code, created_at, resolved_at)
          values (${oldMixedReport}::uuid, ${BIMA}::uuid, 'rude', ${daysAgo(109)}::timestamptz, ${daysAgo(108)}::timestamptz)`
    );
    await dbMod.db.execute(
      sql`insert into class_message_reports (message_id, reporter_id, reason_code, created_at, resolved_at)
          values (${oldMixedReport}::uuid, ${TEACHER}::uuid, 'unsafe', ${daysAgo(109)}::timestamptz, null)`
    );

    // Uji batas batchSize = 2 terlebih dahulu.
    const batch1 = await chat.purgeExpiredMessages({ now, retentionDays: 90, batchSize: 2 });
    assert.equal(batch1.retentionDays, 90);
    assert.equal(batch1.deleted, 2);
    assert.equal(batch1.retainedOpenReports, 2);
    assert.equal(batch1.scanned, 4);

    // Batch kedua menghapus sisa 1 pesan eligible (oldResolved).
    const batch2 = await chat.purgeExpiredMessages({ now, retentionDays: 90, batchSize: 2 });
    assert.equal(batch2.deleted, 1);
    assert.equal(batch2.retainedOpenReports, 2);

    // Jalan ketiga: idempoten (0 terhapus).
    const batch3 = await chat.purgeExpiredMessages({ now, retentionDays: 90, batchSize: 10 });
    assert.equal(batch3.deleted, 0);
    assert.equal(batch3.retainedOpenReports, 2);

    const remaining = await dbMod.db.execute<{ id: string }>(
      sql`select id from class_messages where classroom_id = ${CLASSROOM}::uuid order by id`
    );
    const ids = remaining.rows.map((r) => r.id);
    assert.deepEqual(ids, [oldOpenReport, oldMixedReport, boundary90, recent89]);

    const resolvedReportLeft = await dbMod.db.execute<{ n: number }>(
      sql`select count(*)::int as n from class_message_reports where message_id = ${oldResolved}::uuid`
    );
    assert.equal(Number(resolvedReportLeft.rows[0]?.n), 0, "laporan selesai ikut terhapus lewat cascade");
  });

  await t.test("POST /api/internal/jobs/run menolak secret kosong/salah/pendek dan tetap menjalankan retensi saat AI dijeda", async () => {
    const noAuth = await jobRoute.POST(new NextRequest("http://localhost/api/internal/jobs/run", { method: "POST" }));
    assert.equal(noAuth.status, 401);

    const wrongAuth = await jobRoute.POST(
      new NextRequest("http://localhost/api/internal/jobs/run", {
        method: "POST",
        headers: { "x-job-runner-secret": "salah-banget-123456" },
      })
    );
    assert.equal(wrongAuth.status, 401);

    process.env.JOB_RUNNER_SECRET = "pendek";
    const shortSecret = await jobRoute.POST(
      new NextRequest("http://localhost/api/internal/jobs/run", {
        method: "POST",
        headers: { "x-job-runner-secret": "pendek" },
      })
    );
    assert.equal(shortSecret.status, 401, "wajib fail-closed saat JOB_RUNNER_SECRET < 16 karakter");
    process.env.JOB_RUNNER_SECRET = SECRET;

    // Tambahkan 1 pesan sangat tua (>90 hari) untuk memastikan cron memicu pembersihan walau AI dijeda.
    const ancientId = "94000000-0000-4000-8000-000000000099";
    await dbMod.db.execute(
      sql`insert into class_messages (id, classroom_id, sender_id, body, created_at)
          values (${ancientId}::uuid, ${CLASSROOM}::uuid, ${NARA}::uuid, 'Pesan kuno 200 hari', now() - interval '200 days')`
    );

    process.env.EDUHUB_GENERATION_ENABLED = "false";
    const pausedRes = await jobRoute.POST(
      new NextRequest("http://localhost/api/internal/jobs/run", {
        method: "POST",
        headers: { "x-job-runner-secret": SECRET },
      })
    );
    assert.equal(pausedRes.status, 200);
    const pausedBody = (await pausedRes.json()) as {
      data: {
        claimed: number;
        generationPaused?: boolean;
        chatRetention: { deleted: number; retainedOpenReports: number };
      };
    };
    assert.equal(pausedBody.data.generationPaused, true);
    assert.equal(pausedBody.data.claimed, 0);
    // boundary90 dari tes #1 memakai fixed clock 2026-12-29T00:00Z sehingga terhadap wall-clock sekarang ikut >90 hari.
    assert.ok(pausedBody.data.chatRetention.deleted >= 1, "retensi tetap berjalan walau generate AI dijeda");
    assert.equal(pausedBody.data.chatRetention.retainedOpenReports, 2);
    const ancientLeft = await dbMod.db.execute<{ n: number }>(
      sql`select count(*)::int as n from class_messages where id = ${ancientId}::uuid`
    );
    assert.equal(Number(ancientLeft.rows[0]?.n), 0, "pesan kuno 200 hari ikut terhapus");
    process.env.EDUHUB_GENERATION_ENABLED = "true";
  });

  await t.test("Job runner memproses petualangan sampai ready tanpa /advance dan memulihkan lease kedaluwarsa", async () => {
    const jobId = "95000000-0000-4000-8000-000000000001";
    const intermediate = {
      brief: {
        language: "id",
        educationLevel: "SMP",
        grade: 8,
        difficulty: "beginner",
        topicCount: 3,
        sourceKind: "topic",
        sourceTitle: "Ekosistem dan rantai makanan",
      },
      theme: "emerald",
      title: "Petualangan Cron Z8",
    };

    // Simulasikan job yang sempat dipegang worker mati (lease kedaluwarsa 10 menit lalu).
    await dbMod.db.execute(
      sql`insert into generation_jobs (id, actor_id, source_snapshot_id, input_hash, state, stage, attempts, lease_token, lease_until, next_run_at, request_key, intermediate)
          values (
            ${jobId}::uuid,
            ${NARA}::uuid,
            ${SNAPSHOT}::uuid,
            'z8-input-hash-1',
            'running',
            'prepare',
            1,
            'stale-lease-token',
            now() - interval '10 minutes',
            now() - interval '1 minute',
            'z8-cron-job-1',
            ${JSON.stringify(intermediate)}::jsonb
          )`
    );

    let ticks = 0;
    let state = "running";
    while (ticks < 12 && state !== "ready") {
      ticks += 1;
      await runner.runJobBatch(3, fakeGenerator);
      const row = await dbMod.db.execute<{ state: string; stage: string; adventure_id: string | null }>(
        sql`select state, stage, adventure_id from generation_jobs where id = ${jobId}::uuid`
      );
      state = row.rows[0]?.state ?? "";
    }
    assert.equal(state, "ready", "job selesai tanpa satu pun panggilan /advance browser");

    const finalJob = await dbMod.db.execute<{ adventure_id: string | null; result_version_id: string | null }>(
      sql`select adventure_id, result_version_id from generation_jobs where id = ${jobId}::uuid`
    );
    assert.ok(finalJob.rows[0]?.adventure_id, "petualangan tersimpan");
    assert.ok(finalJob.rows[0]?.result_version_id, "versi petualangan tersimpan");

    const nodeCount = await dbMod.db.execute<{ n: number }>(
      sql`select count(*)::int as n from nodes where version_id = ${finalJob.rows[0].result_version_id}::uuid`
    );
    assert.ok(Number(nodeCount.rows[0]?.n) >= 3, "node pelajaran/latihan/tantangan terbentuk");
  });

  await t.test("runJobBatch tidak menghentikan antrean job sehat saat satu job kena error sementara", async () => {
    const failingJobId = "95000000-0000-4000-8000-000000000002";
    const healthyJobId = "95000000-0000-4000-8000-000000000003";
    const baseIntermediate = {
      brief: {
        language: "id",
        educationLevel: "SMP",
        grade: 8,
        difficulty: "beginner",
        topicCount: 3,
        sourceKind: "topic",
        sourceTitle: "Ekosistem darat",
      },
      theme: "sky",
      title: "Uji Backoff",
    };

    // failingJobId berada di stage 'outline' (akan gagal sementara), healthyJobId di stage 'prepare' (sukses maju).
    await dbMod.db.execute(
      sql`insert into generation_jobs (id, actor_id, source_snapshot_id, input_hash, state, stage, attempts, next_run_at, request_key, intermediate)
          values
            (${failingJobId}::uuid, ${NARA}::uuid, ${SNAPSHOT}::uuid, 'z8-input-hash-fail', 'queued', 'outline', 0, now() - interval '2 minutes', 'z8-fail-job', ${JSON.stringify(baseIntermediate)}::jsonb),
            (${healthyJobId}::uuid, ${NARA}::uuid, ${SNAPSHOT}::uuid, 'z8-input-hash-ok', 'queued', 'prepare', 0, now() - interval '1 minute', 'z8-ok-job', ${JSON.stringify(baseIntermediate)}::jsonb)`
    );

    const flakyGenerator = async () => {
      throw new ProviderError("Simulasi gangguan penyedia");
    };

    const summary = await runner.runJobBatch(2, flakyGenerator);
    assert.equal(summary.claimed, 2, "kedua job harus diklaim meski job pertama kena error sementara");
    assert.equal(summary.skipped, 1, "job pertama dijadwalkan backoff");
    assert.equal(summary.advanced, 1, "job kedua yang sehat tetap maju");

    const healthyRow = await dbMod.db.execute<{ stage: string }>(
      sql`select stage from generation_jobs where id = ${healthyJobId}::uuid`
    );
    assert.equal(healthyRow.rows[0]?.stage, "outline");

    assert.equal(realGeminiCalls, 0, "nol panggilan Gemini sungguhan selama tes Z8");
  });
});
