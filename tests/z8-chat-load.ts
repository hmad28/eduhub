// Skrip uji beban simulasi polling chat kelas (Z8) terhadap PGlite in-memory lokal.
// Jalankan: node tests/z8-chat-load.ts
// PENTING: angka latensi di sini adalah SIMULASI LOKAL PGLITE (bukan latensi jaringan Neon produksi).
import { readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { resolve } from "node:path";
import { performance } from "node:perf_hooks";

const testUrl = "pglite://memory/z8-load";
process.env.Z6_PGLITE_SHIM = "1";
process.env.DATABASE_URL = testUrl;

register("./helpers/register.mjs", import.meta.url);
await new Promise((done) => setImmediate(done));

const { neon } = await import("@neondatabase/serverless");
const chat = await import("../lib/classroom/chat.ts");

const ROOM_COUNT = 50;
const MESSAGES_PER_ROOM = 60;
const STUDENTS_PER_ROOM = 3;
const POLL_ROUNDS = 3;
const POLL_MS = 5000;

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

function round(n: number, digits = 2): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

const roomId = (i: number) => `a8000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const teacherId = (i: number) => `b8000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
const studentId = (room: number, s: number) => `c8000000-0000-4000-8000-${String(room * 10 + s).padStart(12, "0")}`;
const msgId = (room: number, m: number) => `d8000000-0000-4000-8000-${String(room * 1000 + m).padStart(12, "0")}`;

async function seed() {
  const client = neon(testUrl);
  const dir = resolve("lib/db/migrations");
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    const sqlText = readFileSync(resolve(dir, file), "utf8");
    for (const part of sqlText.split(/;(?=\s*(?:\r?\n|$))/)) {
      const statement = part.replace(/^\s*--.*$/gm, "").trim();
      if (statement) await client.query(statement);
    }
  }

  for (let r = 1; r <= ROOM_COUNT; r++) {
    const tid = teacherId(r);
    await client.query(
      "insert into users (id, name, email, created_at, updated_at) values ($1, $2, $3, now(), now()) on conflict do nothing",
      [tid, `Guru Load ${r}`, `guru.load.${r}@eduhub.test`]
    );
    await client.query(
      "insert into user_capabilities (user_id, capability) values ($1, 'teacher') on conflict do nothing",
      [tid]
    );
    await client.query(
      "insert into classrooms (id, owner_id, name, description, chat_enabled, created_at) values ($1, $2, $3, 'Load test', true, now()) on conflict do nothing",
      [roomId(r), tid, `Kelas Beban ${r}`]
    );
    await client.query(
      "insert into class_memberships (classroom_id, user_id, role, joined_at) values ($1, $2, 'owner', now()) on conflict do nothing",
      [roomId(r), tid]
    );

    const students: string[] = [];
    for (let s = 1; s <= STUDENTS_PER_ROOM; s++) {
      const sid = studentId(r, s);
      students.push(sid);
      await client.query(
        "insert into users (id, name, email, created_at, updated_at) values ($1, $2, $3, now(), now()) on conflict do nothing",
        [sid, `Murid ${r}-${s}`, `murid.load.${r}.${s}@eduhub.test`]
      );
      await client.query(
        "insert into class_memberships (classroom_id, user_id, role, joined_at) values ($1, $2, 'student', now()) on conflict do nothing",
        [roomId(r), sid]
      );
    }

    for (let m = 1; m <= MESSAGES_PER_ROOM; m++) {
      const sender = m % 4 === 0 ? tid : students[m % students.length];
      await client.query(
        "insert into class_messages (id, classroom_id, sender_id, body, created_at) values ($1, $2, $3, $4, now() - make_interval(mins => $5)) on conflict do nothing",
        [msgId(r, m), roomId(r), sender, `Pesan uji ${r}-${m} untuk mengukur beban polling chat.`, MESSAGES_PER_ROOM - m]
      );
    }
  }
}

async function runScenario(activePollers: number) {
  const latencies: number[] = [];
  let sends = 0;
  let reads = 0;
  const startAll = performance.now();

  for (let roundIdx = 0; roundIdx < POLL_ROUNDS; roundIdx++) {
    const tasks: Promise<void>[] = [];
    for (let p = 1; p <= activePollers; p++) {
      const r = ((p - 1) % ROOM_COUNT) + 1;
      const sid = studentId(r, ((p - 1) % STUDENTS_PER_ROOM) + 1);
      tasks.push(
        (async () => {
          const t0 = performance.now();
          await chat.getChat(sid, roomId(r));
          // Setiap 5 poller mengirim 1 pesan pada ronde pertama & memanggil markChatRead.
          if (roundIdx === 0 && p % 5 === 0) {
            await chat.sendMessage(sid, roomId(r), {
              id: crypto.randomUUID(),
              body: `Pesan aktif dari ronde ${roundIdx + 1} poller ${p}`,
            });
            sends += 1;
            await chat.markChatRead(sid, roomId(r));
            reads += 1;
          }
          latencies.push(performance.now() - t0);
        })()
      );
    }
    await Promise.all(tasks);
  }

  const totalMs = performance.now() - startAll;
  const sorted = [...latencies].sort((a, b) => a - b);
  const avg = sorted.reduce((acc, v) => acc + v, 0) / sorted.length;
  // Query DB per operasi sesuai kode aktual lib/classroom/chat.ts:
  // getChat = 4 query (requireClassroomMember, roomState, messages, reports)
  // sendMessage (student) = 3 query (requireClassroomMember, roomState, insert)
  // markChatRead = 2 query (requireClassroomMember, update)
  const estDbQueries = latencies.length * 4 + sends * 3 + reads * 2;

  return {
    activePollers,
    pollOps: latencies.length,
    sends,
    markReads: reads,
    estDbQueries,
    totalMs: round(totalMs),
    avgMs: round(avg),
    p50Ms: round(percentile(sorted, 50)),
    p95Ms: round(percentile(sorted, 95)),
    maxMs: round(sorted.at(-1) ?? 0),
    pollsPerSec: round((latencies.length / totalMs) * 1000),
  };
}

console.log("=================================================================");
console.log("UJI BEBAN CHAT KELAS (Z8) - SIMULASI LOKAL PGLITE (IN-MEMORY)");
console.log("BUKAN angka latensi jaringan / koneksi Neon PostgreSQL produksi.");
console.log(`Seed: ${ROOM_COUNT} kelas, ${MESSAGES_PER_ROOM} pesan/kelas, ${POLL_ROUNDS} ronde.`);
console.log("=================================================================");

const tSeed = performance.now();
await seed();
console.log(`Seed selesai dalam ${round(performance.now() - tSeed)} ms.\n`);

console.log("Hasil Simulasi Lokal (PGlite):");
for (const count of [5, 10, 20, 50]) {
  const result = await runScenario(count);
  console.log(JSON.stringify(result));
}

console.log("\nProyeksi Beban Analitis (query DB/detik & query DB/jam, 4 query per getChat idle):");
const strategies = [
  { name: "Saat ini (tetap 5s)", intervalSec: POLL_MS / 1000, queriesPerPoll: 4 },
  { name: "Hapus query roomState ganda (5s)", intervalSec: POLL_MS / 1000, queriesPerPoll: 3 },
  { name: "Backoff idle (rata-rata 15s, 4q)", intervalSec: 15, queriesPerPoll: 4 },
  { name: "Gabungan: 3q + backoff idle 15s", intervalSec: 15, queriesPerPoll: 3 },
  { name: "Gabungan: 3q + backoff panjang 30s", intervalSec: 30, queriesPerPoll: 3 },
];
for (const users of [10, 50, 100, 500]) {
  console.log(`\nPengguna tab aktif bersamaan = ${users}:`);
  for (const s of strategies) {
    const qps = round((users / s.intervalSec) * s.queriesPerPoll);
    const qph = Math.round(qps * 3600);
    console.log(`  - ${s.name.padEnd(36)} => ${String(qps).padStart(6)} query/dtk | ${qph.toLocaleString("en-US").padStart(10)} query/jam`);
  }
}
