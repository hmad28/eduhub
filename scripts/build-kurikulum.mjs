// Offline step: reads the Kemdikbud textbooks in ./materi and writes data/kurikulum.json,
// a small map of jenjang/kelas/mapel -> chapter list. Run it by hand; the PDFs are not deployed.
//   node scripts/build-kurikulum.mjs            all books
//   LIMIT=3 node scripts/build-kurikulum.mjs    first 3 books (smoke test)
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { extractText, getDocumentProxy } from "unpdf";

process.loadEnvFile?.(".env.local");

const ROOT = "materi";
const RAW = "data/kurikulum-raw.json";
const OUT = "data/kurikulum.json";
const KEYS = [process.env.GEMINI_API_KEY_1, process.env.GEMINI_API_KEY_2, process.env.GEMINI_API_KEY_3].filter(Boolean);
if (!KEYS.length) throw new Error("GEMINI_API_KEY_1 is not set");

const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
const SKIP = /panduan guru|buku guru|audio|modul|projek penguatan|panduan pembelajaran/i;

// Title keywords -> app subject ids (see lib/constants.ts). A book can feed several ids.
const SUBJECTS = [
  [/matematika/i, ["matematika"]],
  [/bahasa indonesia/i, ["bahasa-indonesia"]],
  [/bahasa inggris/i, ["bahasa-inggris"]],
  [/ilmu pengetahuan alam dan sosial/i, ["ipa", "ips"]],
  [/ilmu pengetahuan alam/i, ["ipa"]],
  [/ilmu pengetahuan sosial/i, ["ips"]],
  [/pendidikan pancasila|pancasila/i, ["pkn"]],
  [/jasmani|olahraga/i, ["pjok"]],
  [/sejarah/i, ["sejarah"]],
  [/fisika/i, ["fisika"]],
  [/kimia/i, ["kimia"]],
  [/biologi/i, ["biologi"]],
  [/geografi/i, ["geografi"]],
  [/ekonomi/i, ["ekonomi"]],
  [/sosiologi/i, ["sosiologi"]],
  [/^seni|seni (rupa|musik|tari|teater)|prakarya/i, ["seni-budaya"]],
];

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".pdf") ? [p] : [];
  });
}

function parseBook(path) {
  const name = basename(path, ".pdf");
  if (SKIP.test(name)) return null;
  const m = name.match(/^(.*?)\s+untuk\s+(SD|SMP|SMA)[^\s]*\s+Kelas\s+([IVX]+)/i);
  if (!m) return null;
  const kelas = ROMAN[m[3].toUpperCase()];
  const title = m[1].trim();
  const hit = SUBJECTS.find(([re]) => re.test(title));
  if (!kelas || !hit) return null;
  return { path, title, jenjang: m[2].toUpperCase(), kelas, mapel: hit[1], revisi: /revisi/i.test(name) };
}

const genAI = KEYS.map((k) => new GoogleGenerativeAI(k));
let turn = 0;

const schema = {
  type: SchemaType.OBJECT,
  properties: {
    bab: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          judul: { type: SchemaType.STRING },
          subtopik: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
        },
        required: ["judul", "subtopik"],
      },
    },
  },
  required: ["bab"],
};

async function tocText(path) {
  const pdf = await getDocumentProxy(new Uint8Array(readFileSync(path)));
  const { text } = await extractText(pdf, { mergePages: false });
  const head = text.slice(0, 30).map((t) => t.replace(/\s+/g, " ").trim());
  // The TOC heading opens the page, usually after a roman page number ("vi Daftar Isi ...").
  let start = head.findIndex((t) => /^[ivxlc\d]{0,6}\s*daftar isi/i.test(t));
  if (start < 0) start = head.findIndex((t) => /daftar isi/i.test(t) && t.length > 400);
  if (start < 0) return "";
  return head.slice(start, start + 3).join("\n").replace(/(\s?\.){3,}/g, " ... ").slice(0, 12000);
}

async function askToc(toc) {
  const prompt = `Berikut teks daftar isi sebuah buku pelajaran. Ambil daftar bab dalam urutan buku beserta subtopiknya.
- Abaikan kata pengantar, prakata, daftar isi/gambar/tabel, glosarium, indeks, daftar pustaka, dan nomor halaman.
- "judul" berisi nama bab tanpa kata "Bab I" dan tanpa nomor halaman.
- "subtopik" berisi judul sub-bagian bab itu (A., B., 1., 2.), maksimal 8 per bab. Boleh kosong.
- Jangan mengarang bab yang tidak ada di teks.

<daftar_isi>
${toc}
</daftar_isi>`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const model = genAI[turn++ % genAI.length].getGenerativeModel({
        model: "gemini-2.5-flash",
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: schema,
          temperature: 0,
          maxOutputTokens: 8192,
          thinkingConfig: { thinkingBudget: 0 },
        },
      });
      const res = await model.generateContent(prompt);
      return JSON.parse(res.response.text()).bab ?? [];
    } catch (e) {
      if (/429|quota/i.test(String(e.message ?? e))) throw e;
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      if (attempt === 3) throw e;
    }
  }
}

mkdirSync("data", { recursive: true });
const raw = existsSync(RAW) ? JSON.parse(readFileSync(RAW, "utf8")) : {};

let books = ["SD", "SD_MI", "SMP", "SMP_MTS", "SMA", "SMA_MA", "SMA_SMK", "SMA_SMK_MA", "SMA_SMK_MA_MAK", "SMA_MA_SMK_MAK"]
  .filter((d) => existsSync(join(ROOT, d)))
  .flatMap((d) => walk(join(ROOT, d)))
  .map(parseBook)
  .filter(Boolean);

// One entry per jenjang/kelas/title; prefer the revised edition.
const byKey = new Map();
for (const b of books) {
  const k = `${b.jenjang}|${b.kelas}|${b.title.toLowerCase()}`;
  const cur = byKey.get(k);
  if (!cur || (b.revisi && !cur.revisi)) byKey.set(k, b);
}
books = [...byKey.values()];
if (process.env.LIMIT) books = books.slice(0, Number(process.env.LIMIT));
console.log(`${books.length} books to process`);

let done = 0;
let stop = false;
const queue = [...books];
async function worker() {
  while (queue.length) {
    const b = queue.shift();
    const key = `${b.jenjang}|${b.kelas}|${b.title}`;
    if (stop) return;
    if (raw[key] && (raw[key].bab?.length || raw[key].note === "no toc page found")) { done++; continue; }
    try {
      const toc = await tocText(b.path);
      if (!toc) { raw[key] = { ...meta(b), bab: [], note: "no toc page found" }; }
      else raw[key] = { ...meta(b), bab: await askToc(toc) };
    } catch (e) {
      if (/429|quota/i.test(String(e.message ?? e))) {
        stop = true;
        console.log("Gemini quota exhausted (429). Stopping; rerun later to resume.");
        return;
      }
      raw[key] = { ...meta(b), bab: [], note: `error: ${String(e.message ?? e).slice(0, 120)}` };
    }
    done++;
    console.log(`[${done}/${books.length}] ${key} -> ${raw[key].bab.length} bab${raw[key].note ? ` (${raw[key].note})` : ""}`);
    writeFileSync(RAW, JSON.stringify(raw, null, 1));
  }
}
function meta(b) {
  return { jenjang: b.jenjang, kelas: b.kelas, title: b.title, mapel: b.mapel };
}
await Promise.all([worker(), worker()]);

// Final shape: "SMP|7|matematika" -> [{ buku, bab }]
const out = {};
for (const e of Object.values(raw)) {
  if (!e.bab?.length) continue;
  for (const m of e.mapel) (out[`${e.jenjang}|${e.kelas}|${m}`] ??= []).push({ buku: e.title, bab: e.bab });
}
writeFileSync(OUT, JSON.stringify(out));
const missing = Object.values(raw).filter((e) => !e.bab?.length);
console.log(`wrote ${Object.keys(out).length} keys to ${OUT}; ${missing.length} books without chapters`);
