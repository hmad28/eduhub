// Checks answer keys in the question bank by having Gemini solve each question blind.
// Quota-aware: processes at most MAX_CALLS requests per run, highest-risk and most-used first,
// and stops at the first 429. Questions whose blind answer disagrees with the key are deactivated
// (aktif=false, with a note), never deleted, so they can be reviewed and restored.
//
//   node scripts/verify-bank.mjs                 default budget (30 requests = 300 questions)
//   MAX_CALLS=100 node scripts/verify-bank.mjs   bigger budget
//   DRY=1 node scripts/verify-bank.mjs           report only, change nothing
process.loadEnvFile(".env.local");
import { neon } from "@neondatabase/serverless";
import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";

const sql = neon(process.env.DATABASE_URL);
const KEYS = [1, 2, 3].map((n) => process.env[`GEMINI_API_KEY_${n}`]).filter(Boolean);
const MAX_CALLS = Number(process.env.MAX_CALLS ?? 30);
const CHUNK = 10;
const DRY = !!process.env.DRY;
const OPSI = ["A", "B", "C", "D", "E"];

// Subjects where a wrong key is most likely (multi-step calculation) go first.
const RISK = ["matematika", "fisika", "kimia", "ekonomi", "ipa", "biologi"];

const schema = {
  type: SchemaType.ARRAY,
  items: {
    type: SchemaType.OBJECT,
    properties: {
      i: { type: SchemaType.INTEGER },
      jawaban: { type: SchemaType.STRING, format: "enum", enum: [...OPSI, "X"] },
    },
    required: ["i", "jawaban"],
  },
};

let turn = 0;
async function solve(chunk, jenjang, kelas) {
  const list = chunk
    .map((q, i) => `${i}. ${q.soal.pertanyaan}\n` + OPSI.map((k) => `   ${k}. ${q.soal.opsi[k]}`).join("\n"))
    .join("\n\n");
  const prompt = `Kerjakan soal pilihan ganda untuk siswa ${jenjang} kelas ${kelas} berikut. Selesaikan sendiri dengan teliti, termasuk menghitung ulang. Beri huruf jawaban yang benar untuk tiap soal. Jika tidak ada pilihan yang benar, atau lebih dari satu benar, jawab "X".

${list}`;
  const model = new GoogleGenerativeAI(KEYS[turn++ % KEYS.length]).getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: schema,
      temperature: 0,
      // Thinking tokens count against this limit; too small and the JSON is cut off.
      maxOutputTokens: 12288,
      thinkingConfig: { thinkingBudget: 4096 },
    },
  });
  const res = await model.generateContent(prompt);
  const parsed = JSON.parse(res.response.text());
  return new Map(parsed.map((p) => [p.i, p.jawaban]));
}

const rows = await sql`
  select id, jenjang, kelas, semester, mapel_id, soal, use_count
  from question_bank
  where aktif and tipe = 'pg' and verified_at is null
  order by use_count desc`;
rows.sort((a, b) => {
  const ra = RISK.includes(a.mapel_id) ? 0 : 1;
  const rb = RISK.includes(b.mapel_id) ? 0 : 1;
  return ra - rb || b.use_count - a.use_count;
});
console.log(`${rows.length} unverified PG questions; budget ${MAX_CALLS} calls (${MAX_CALLS * CHUNK} questions)${DRY ? " [DRY RUN]" : ""}`);

// Group by scope so each request is one class level.
const byScope = new Map();
for (const r of rows) {
  const k = `${r.jenjang}|${r.kelas}`;
  (byScope.get(k) ?? byScope.set(k, []).get(k)).push(r);
}

let calls = 0, checked = 0, ok = 0, mismatch = 0, unclear = 0;
const flagged = [];
outer: for (const [k, list] of byScope) {
  const [jenjang, kelas] = k.split("|");
  for (let i = 0; i < list.length; i += CHUNK) {
    if (calls >= MAX_CALLS) break outer;
    const chunk = list.slice(i, i + CHUNK);
    let answers;
    calls++; // failed requests spend quota too
    try {
      answers = await solve(chunk, jenjang, kelas);
    } catch (e) {
      const msg = String(e.message ?? e);
      if (/429|quota/i.test(msg)) { console.log("Quota exhausted (429). Stopping; rerun later."); break outer; }
      console.log("request failed, skipping chunk:", msg.slice(0, 100));
      continue;
    }
    for (const [idx, q] of chunk.entries()) {
      const got = answers.get(idx);
      if (!got) continue;
      checked++;
      if (got === q.soal.jawabanBenar) {
        ok++;
        if (!DRY) await sql`update question_bank set verified_at = now() where id = ${q.id}`;
      } else {
        got === "X" ? unclear++ : mismatch++;
        flagged.push({ id: q.id, scope: `${q.jenjang}${q.kelas} S${q.semester} ${q.mapel_id}`, key: q.soal.jawabanBenar, got, q: q.soal.pertanyaan.replace(/\s+/g, " ").slice(0, 90) });
        if (!DRY) await sql`update question_bank set aktif = false, catatan = ${`verifikasi: kunci ${q.soal.jawabanBenar}, model menjawab ${got}`}, verified_at = now() where id = ${q.id}`;
      }
    }
    if (calls % 5 === 0) console.log(`  ${calls}/${MAX_CALLS} calls, ${checked} checked, ${ok} ok, ${mismatch + unclear} flagged`);
  }
}

console.log(`\ndone: ${calls} calls, ${checked} questions checked, ${ok} agree with key, ${mismatch} disagree, ${unclear} unclear/ambiguous`);
for (const f of flagged.slice(0, 40)) console.log(`- [${f.scope}] key ${f.key} vs model ${f.got}: ${f.q}`);
