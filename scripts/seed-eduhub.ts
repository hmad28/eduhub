import process from "node:process";
import { randomUUID, createHash, createHmac } from "node:crypto";
import { existsSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import bcrypt from "bcryptjs";

for (const envFile of [".env.local", ".env"]) {
  if (existsSync(envFile)) process.loadEnvFile(envFile);
}

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) { console.error("DATABASE_URL belum diatur."); process.exit(1); }
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD;
if (!DEMO_PASSWORD || DEMO_PASSWORD.length < 8) { console.error("SEED_DEMO_PASSWORD belum diatur (minimal 8 karakter)."); process.exit(1); }
const CLASS_INVITE_SECRET = process.env.CLASS_INVITE_SECRET;
if (!CLASS_INVITE_SECRET || CLASS_INVITE_SECRET.length < 16) { console.error("CLASS_INVITE_SECRET belum diatur (minimal 16 karakter)."); process.exit(1); }
const DEMO_PASSWORD_HASH: string = await bcrypt.hash(DEMO_PASSWORD, 12);
const sql = neon(DATABASE_URL);
const ROTATE_INVITE = process.argv.includes("--rotate-invite");

const IDS = {
  teacher: "11111111-1111-4111-8111-111111111111",
  nara: "22222222-2222-4222-8222-222222222222",
  bima: "33333333-3333-4333-8333-333333333333",
  outsider: "44444444-4444-4444-8444-444444444444",
  classroom: "55555555-5555-4555-8555-555555555555",
  adventure: "66666666-6666-4666-8666-666666666666",
  version: "77777777-7777-4777-8777-777777777777",
  source: "88888888-8888-4888-8888-888888888888",
  publication: "99999999-9999-4999-8999-999999999999",
  topic1: "aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
  topic2: "aaaaaaa2-aaaa-4aaa-8aaa-aaaaaaaaaaa2",
  topic3: "aaaaaaa3-aaaa-4aaa-8aaa-aaaaaaaaaaa3",
  topic4: "aaaaaaa4-aaaa-4aaa-8aaa-aaaaaaaaaaa4",
  node1: "bbbbbbb1-bbbb-4bbb-8bbb-bbbbbbbbbbb1",
  node2: "bbbbbbb2-bbbb-4bbb-8bbb-bbbbbbbbbbb2",
  node3: "bbbbbbb3-bbbb-4bbb-8bbb-bbbbbbbbbbb3",
  node4: "bbbbbbb4-bbbb-4bbb-8bbb-bbbbbbbbbbb4",
  node5: "bbbbbbb5-bbbb-4bbb-8bbb-bbbbbbbbbbb5",
  naraContext: "ccccccc1-cccc-4ccc-8ccc-ccccccccccc1",
  naraSession1: "ddddddd1-dddd-4ddd-8ddd-ddddddddddd1",
  naraSession2: "ddddddd2-dddd-4ddd-8ddd-ddddddddddd2",
} as const;

const EMAILS = {
  teacher: "guru.rina.demo@eduhub.local",
  nara: "nara.demo@eduhub.local",
  bima: "bima.demo@eduhub.local",
  outsider: "outsider.demo@eduhub.local",
} as const;

const RAW_SEGMENTS = [
  { id: "S1", label: "S1", text: "Ekosistem tersusun atas dua komponen utama: komponen biotik (makhluk hidup seperti tumbuhan, hewan, dan mikroorganisme) serta komponen abiotik (unsur tak hidup seperti cahaya matahari, air, tanah, udara, dan suhu). Keduanya saling memengaruhi dalam satu lingkungan." },
  { id: "S2", label: "S2", text: "Tumbuhan hijau dan alga berperan sebagai produsen karena mampu membuat makanannya sendiri melalui fotosintesis dengan memanfaatkan cahaya matahari, air, dan karbon dioksida untuk menghasilkan glukosa serta oksigen." },
  { id: "S3", label: "S3", text: "Rantai makanan menggambarkan aliran energi satu arah melalui proses makan dan dimakan. Konsumen tingkat I umumnya hewan pemakan tumbuhan (herbivora), sedangkan konsumen tingkat II dan III adalah pemakan hewan lain (karnivora) atau pemakan segala (omnivora)." },
  { id: "S4", label: "S4", text: "Pengurai (dekomposer) seperti bakteri dan jamur memecah sisa makhluk hidup yang telah mati menjadi zat hara yang kembali ke tanah dan diserap tumbuhan. Jika salah satu populasi dalam rantai makanan menghilang, keseimbangan ekosistem dapat terganggu." },
];
function withOffsets(segs: typeof RAW_SEGMENTS) {
  let cursor = 0;
  return segs.map((s, i) => { const start = cursor; const end = start + s.text.length; cursor = end + 2; return { ...s, charStart: start, charEnd: end, index: i + 1 }; });
}
const SEGMENTS = withOffsets(RAW_SEGMENTS);
const FULL_TEXT = SEGMENTS.map((s) => s.text).join("\n\n");
const SOURCE_HASH = createHash("sha256").update(FULL_TEXT).digest("hex");
const digestInviteCode = (code: string) => createHmac("sha256", CLASS_INVITE_SECRET).update(code).digest("hex");

async function upsertUser(p: { id: string; name: string; email: string }) {
  await sql`insert into users (id, name, email, password, role, created_at, updated_at)
    values (${p.id}::uuid, ${p.name}, ${p.email}, ${DEMO_PASSWORD_HASH}, 'user', now(), now())
    on conflict (email) do update set name = excluded.name, password = excluded.password, updated_at = now()`;
  const rows = await sql`select id from users where email = ${p.email} limit 1`;
  return rows[0].id as string;
}
async function ensurePrefs(userId: string) {
  await sql`insert into user_preferences (user_id, locale, timezone, reduced_motion, sound_enabled, updated_at)
    values (${userId}::uuid, 'id', 'Asia/Jakarta', false, false, now()) on conflict (user_id) do nothing`;
}
async function ensureCapability(userId: string, capability: string, grantedBy: string) {
  await sql`insert into user_capabilities (user_id, capability, granted_by, granted_at)
    values (${userId}::uuid, ${capability}, ${grantedBy}::uuid, now()) on conflict (user_id, capability) do nothing`;
}

type ItemSeed = { id: string; topicId: string; kind: "mcq"|"true_false"|"matching"; poolKind: "practice"|"challenge"|"recovery"; difficulty: "beginner"|"intermediate"; explanation: string; sourceRefs: string[]; publicPayload: unknown; answerPayload: unknown; canonical: string; };
const hc = (v: string) => createHash("sha256").update(v).digest("hex");
function mcq(o: {id:string;topicId:string;poolKind:ItemSeed["poolKind"];difficulty:ItemSeed["difficulty"];prompt:string;options:{id:string;text:string}[];correctOptionId:string;explanation:string;sourceRefs:string[]}): ItemSeed {
  return { id:o.id, topicId:o.topicId, kind:"mcq", poolKind:o.poolKind, difficulty:o.difficulty, explanation:o.explanation, sourceRefs:o.sourceRefs, publicPayload:{prompt:o.prompt,options:o.options}, answerPayload:{correctOptionId:o.correctOptionId}, canonical:`mcq|${o.topicId}|${o.prompt}|${o.correctOptionId}` };
}
function tf(o: {id:string;topicId:string;poolKind:ItemSeed["poolKind"];difficulty:ItemSeed["difficulty"];prompt:string;correct:boolean;explanation:string;sourceRefs:string[]}): ItemSeed {
  return { id:o.id, topicId:o.topicId, kind:"true_false", poolKind:o.poolKind, difficulty:o.difficulty, explanation:o.explanation, sourceRefs:o.sourceRefs, publicPayload:{prompt:o.prompt}, answerPayload:{correct:o.correct}, canonical:`tf|${o.topicId}|${o.prompt}|${o.correct}` };
}
function matching(o: {id:string;topicId:string;poolKind:ItemSeed["poolKind"];difficulty:ItemSeed["difficulty"];prompt:string;left:{id:string;text:string}[];right:{id:string;text:string}[];pairs:{leftId:string;rightId:string}[];explanation:string;sourceRefs:string[]}): ItemSeed {
  return { id:o.id, topicId:o.topicId, kind:"matching", poolKind:o.poolKind, difficulty:o.difficulty, explanation:o.explanation, sourceRefs:o.sourceRefs, publicPayload:{prompt:o.prompt,left:o.left,right:o.right}, answerPayload:{pairs:o.pairs}, canonical:`matching|${o.topicId}|${o.prompt}|${o.pairs.map(p=>`${p.leftId}:${p.rightId}`).join(",")}` };
}

const items: ItemSeed[] = [
  mcq({id:"10000001-0000-4000-8000-000000000001",topicId:IDS.topic1,poolKind:"practice",difficulty:"beginner",prompt:"Manakah yang termasuk komponen abiotik dalam sebuah ekosistem?",options:[{id:"a",text:"Cahaya matahari"},{id:"b",text:"Rumput"},{id:"c",text:"Belalang"},{id:"d",text:"Jamur"}],correctOptionId:"a",explanation:"Komponen abiotik adalah unsur tak hidup seperti cahaya matahari, air, tanah, dan udara.",sourceRefs:["S1"]}),
  tf({id:"10000001-0000-4000-8000-000000000002",topicId:IDS.topic1,poolKind:"practice",difficulty:"beginner",prompt:"Tanah dan air termasuk komponen biotik karena dibutuhkan makhluk hidup.",correct:false,explanation:"Tanah dan air adalah komponen abiotik (tak hidup), meskipun dibutuhkan makhluk hidup.",sourceRefs:["S1"]}),
  mcq({id:"10000001-0000-4000-8000-000000000003",topicId:IDS.topic1,poolKind:"recovery",difficulty:"beginner",prompt:"Contoh komponen biotik di kebun sekolah adalah...",options:[{id:"a",text:"Suhu udara"},{id:"b",text:"Cacing tanah"},{id:"c",text:"Cahaya lampu"},{id:"d",text:"Batu"}],correctOptionId:"b",explanation:"Cacing tanah adalah makhluk hidup sehingga termasuk komponen biotik.",sourceRefs:["S1"]}),
  mcq({id:"10000002-0000-4000-8000-000000000001",topicId:IDS.topic2,poolKind:"practice",difficulty:"beginner",prompt:"Mengapa tumbuhan hijau disebut produsen dalam ekosistem?",options:[{id:"a",text:"Mampu membuat makanan sendiri lewat fotosintesis"},{id:"b",text:"Memakan hewan kecil"},{id:"c",text:"Menguraikan sisa makhluk hidup"},{id:"d",text:"Hanya hidup di air"}],correctOptionId:"a",explanation:"Produsen menghasilkan makanannya sendiri menggunakan cahaya matahari, air, dan karbon dioksida.",sourceRefs:["S2"]}),
  matching({id:"10000002-0000-4000-8000-000000000002",topicId:IDS.topic2,poolKind:"practice",difficulty:"beginner",prompt:"Pasangkan bahan/proses fotosintesis dengan perannya.",left:[{id:"l1",text:"Cahaya matahari"},{id:"l2",text:"Karbon dioksida"},{id:"l3",text:"Oksigen"}],right:[{id:"r1",text:"Sumber energi fotosintesis"},{id:"r2",text:"Bahan baku dari udara"},{id:"r3",text:"Hasil sampingan fotosintesis"}],pairs:[{leftId:"l1",rightId:"r1"},{leftId:"l2",rightId:"r2"},{leftId:"l3",rightId:"r3"}],explanation:"Fotosintesis memakai cahaya matahari dan karbon dioksida untuk menghasilkan glukosa dan oksigen.",sourceRefs:["S2"]}),
  mcq({id:"10000002-0000-4000-8000-000000000003",topicId:IDS.topic2,poolKind:"recovery",difficulty:"beginner",prompt:"Gas apa yang dihasilkan tumbuhan hijau sebagai hasil sampingan proses fotosintesis?",options:[{id:"a",text:"Oksigen"},{id:"b",text:"Nitrogen murni"},{id:"c",text:"Karbon monoksida"},{id:"d",text:"Helium"}],correctOptionId:"a",explanation:"Fotosintesis menghasilkan glukosa dan oksigen.",sourceRefs:["S2"]}),
  mcq({id:"10000003-0000-4000-8000-000000000001",topicId:IDS.topic3,poolKind:"practice",difficulty:"beginner",prompt:"Urutan rantai makanan yang benar adalah...",options:[{id:"a",text:"Ular -> Padi -> Tikus"},{id:"b",text:"Tikus -> Padi -> Ular"},{id:"c",text:"Padi -> Tikus -> Ular"},{id:"d",text:"Padi -> Ular -> Tikus"}],correctOptionId:"c",explanation:"Energi mengalir dari produsen (padi) ke konsumen I (tikus) lalu konsumen II (ular).",sourceRefs:["S3"]}),
  tf({id:"10000003-0000-4000-8000-000000000002",topicId:IDS.topic3,poolKind:"practice",difficulty:"beginner",prompt:"Aliran energi pada rantai makanan bergerak dari produsen menuju konsumen tingkat I lalu ke konsumen tingkat berikutnya.",correct:true,explanation:"Energi berpindah satu arah mulai dari produsen ke konsumen tingkat I, II, dan seterusnya.",sourceRefs:["S3"]}),
  mcq({id:"10000003-0000-4000-8000-000000000003",topicId:IDS.topic3,poolKind:"recovery",difficulty:"beginner",prompt:"Di ekosistem sawah (Padi -> Tikus -> Ular -> Elang), apa kemungkinan yang terjadi jika populasi ular menurun drastis?",options:[{id:"a",text:"Populasi tikus meningkat"},{id:"b",text:"Padi langsung berubah jadi konsumen"},{id:"c",text:"Cahaya matahari menghilang"},{id:"d",text:"Bakteri berhenti mengurai"}],correctOptionId:"a",explanation:"Berkurangnya predator (ular) menurunkan tekanan pemangsaan sehingga populasi tikus cenderung naik.",sourceRefs:["S4"]}),
  tf({id:"10000004-0000-4000-8000-000000000001",topicId:IDS.topic4,poolKind:"practice",difficulty:"beginner",prompt:"Jamur dan bakteri membantu mengembalikan zat hara dari sisa makhluk hidup ke tanah.",correct:true,explanation:"Pengurai (dekomposer) memecah sisa makhluk hidup menjadi zat hara yang berguna kembali bagi tumbuhan.",sourceRefs:["S4"]}),
  matching({id:"10000004-0000-4000-8000-000000000002",topicId:IDS.topic4,poolKind:"practice",difficulty:"beginner",prompt:"Pasangkan organisme dengan perannya dalam ekosistem.",left:[{id:"l1",text:"Tumbuhan hijau"},{id:"l2",text:"Kelinci"},{id:"l3",text:"Bakteri pengurai"}],right:[{id:"r1",text:"Produsen"},{id:"r2",text:"Konsumen tingkat I"},{id:"r3",text:"Dekomposer"}],pairs:[{leftId:"l1",rightId:"r1"},{leftId:"l2",rightId:"r2"},{leftId:"l3",rightId:"r3"}],explanation:"Masing-masing memiliki peran berbeda dalam menjaga siklus materi dan energi di ekosistem.",sourceRefs:["S2","S3","S4"]}),
  mcq({id:"10000004-0000-4000-8000-000000000003",topicId:IDS.topic4,poolKind:"recovery",difficulty:"beginner",prompt:"Apa dampak utama jika pengurai hilang dari suatu ekosistem?",options:[{id:"a",text:"Matahari berhenti bersinar"},{id:"b",text:"Produsen berubah jadi karnivora"},{id:"c",text:"Zat hara sulit kembali ke tanah"},{id:"d",text:"Air menjadi komponen biotik"}],correctOptionId:"c",explanation:"Tanpa pengurai, sisa makhluk hidup tidak terurai sehingga daur zat hara terganggu.",sourceRefs:["S4"]}),
  mcq({id:"10000005-0000-4000-8000-000000000001",topicId:IDS.topic1,poolKind:"challenge",difficulty:"beginner",prompt:"Kelompok yang seluruhnya berisi komponen abiotik adalah...",options:[{id:"a",text:"Air, rumput, tanah"},{id:"b",text:"Air, tanah, udara"},{id:"c",text:"Jamur, bakteri, cacing"},{id:"d",text:"Padi, tikus, ular"}],correctOptionId:"b",explanation:"Air, tanah, dan udara adalah unsur tak hidup (abiotik).",sourceRefs:["S1"]}),
  mcq({id:"10000005-0000-4000-8000-000000000002",topicId:IDS.topic2,poolKind:"challenge",difficulty:"beginner",prompt:"Bahan yang dibutuhkan tumbuhan untuk fotosintesis adalah...",options:[{id:"a",text:"Oksigen dan nitrogen"},{id:"b",text:"Garam dan helium"},{id:"c",text:"Karbon monoksida dan asap"},{id:"d",text:"Air dan karbon dioksida"}],correctOptionId:"d",explanation:"Fotosintesis memanfaatkan air dan karbon dioksida dengan bantuan cahaya matahari.",sourceRefs:["S2"]}),
  tf({id:"10000005-0000-4000-8000-000000000003",topicId:IDS.topic3,poolKind:"challenge",difficulty:"beginner",prompt:"Konsumen tingkat I biasanya adalah hewan herbivora pemakan tumbuhan.",correct:true,explanation:"Konsumen tingkat I memakan produsen (tumbuhan), sehingga umumnya herbivora.",sourceRefs:["S3"]}),
  mcq({id:"10000005-0000-4000-8000-000000000004",topicId:IDS.topic4,poolKind:"challenge",difficulty:"beginner",prompt:"Jika populasi katak di sawah berkurang drastis, populasi yang paling mungkin meningkat adalah...",options:[{id:"a",text:"Padi"},{id:"b",text:"Serangga pemakan daun"},{id:"c",text:"Tanah"},{id:"d",text:"Cahaya matahari"}],correctOptionId:"b",explanation:"Katak memakan serangga; bila katak berkurang, serangga dapat meningkat.",sourceRefs:["S4"]}),
  tf({id:"10000005-0000-4000-8000-000000000005",topicId:IDS.topic2,poolKind:"challenge",difficulty:"beginner",prompt:"Tanpa cahaya matahari, tumbuhan hijau tetap dapat melakukan fotosintesis secara normal.",correct:false,explanation:"Cahaya matahari adalah sumber energi utama fotosintesis.",sourceRefs:["S2"]}),
  matching({id:"10000005-0000-4000-8000-000000000006",topicId:IDS.topic3,poolKind:"challenge",difficulty:"beginner",prompt:"Pasangkan istilah rantai makanan dengan contohnya.",left:[{id:"l1",text:"Produsen"},{id:"l2",text:"Konsumen I"},{id:"l3",text:"Dekomposer"}],right:[{id:"r1",text:"Padi"},{id:"r2",text:"Belalang"},{id:"r3",text:"Jamur"}],pairs:[{leftId:"l1",rightId:"r1"},{leftId:"l2",rightId:"r2"},{leftId:"l3",rightId:"r3"}],explanation:"Padi produsen, belalang konsumen I pemakan padi, jamur pengurai sisa makhluk hidup.",sourceRefs:["S2","S3","S4"]}),
];
async function main() {
  console.log("Seeding EduHub demo data...");
  const teacherId = await upsertUser({ id: IDS.teacher, name: "Guru Rina", email: EMAILS.teacher });
  const naraId = await upsertUser({ id: IDS.nara, name: "Nara", email: EMAILS.nara });
  const bimaId = await upsertUser({ id: IDS.bima, name: "Bima", email: EMAILS.bima });
  const outsiderId = await upsertUser({ id: IDS.outsider, name: "Outsider", email: EMAILS.outsider });
  for (const uid of [teacherId, naraId, bimaId, outsiderId]) await ensurePrefs(uid);
  await ensureCapability(teacherId, "teacher", teacherId);

  await sql`insert into source_snapshots (id, owner_id, material_id, storage_key, kind, title, text, segments, total_chars, used_chars, truncated, hash, created_at)
    values (${IDS.source}::uuid, ${teacherId}::uuid, null, null, 'material', 'Ekosistem & Rantai Makanan (Demo)', ${FULL_TEXT}, ${JSON.stringify(SEGMENTS)}::jsonb, ${FULL_TEXT.length}, ${FULL_TEXT.length}, false, ${SOURCE_HASH}, now())
    on conflict (id) do update set title=excluded.title, text=excluded.text, segments=excluded.segments, total_chars=excluded.total_chars, used_chars=excluded.used_chars, truncated=excluded.truncated, hash=excluded.hash`;

  await sql`insert into adventures (id, owner_id, title, archived_at, created_at, updated_at)
    values (${IDS.adventure}::uuid, ${teacherId}::uuid, 'Ekspedisi Ekosistem: Rantai Makanan', null, now(), now())
    on conflict (id) do update set title=excluded.title, updated_at=now()`;

  await sql`insert into adventure_versions (id, adventure_id, version_no, source_snapshot_id, state, language, education_level, grade, theme, schema_version, revision_no, reviewed_by, reviewed_at, reviewed_revision, created_at)
    values (${IDS.version}::uuid, ${IDS.adventure}::uuid, 1, ${IDS.source}::uuid, 'PUBLISHED', 'id', 'SMP', 8, 'emerald', 1, 1, ${teacherId}::uuid, now(), 1, now())
    on conflict (id) do update set state=excluded.state, reviewed_by=excluded.reviewed_by, reviewed_at=excluded.reviewed_at, reviewed_revision=excluded.reviewed_revision`;

  const topics = [
    { id: IDS.topic1, key: "komponen-ekosistem", title: "Komponen Ekosistem", objective: "Membedakan komponen biotik dan abiotik di lingkungan sekitar.", refs: ["S1"], sort: 0 },
    { id: IDS.topic2, key: "produsen-fotosintesis", title: "Produsen & Fotosintesis", objective: "Menjelaskan peran produsen dan bahan/hasil fotosintesis.", refs: ["S2"], sort: 1 },
    { id: IDS.topic3, key: "rantai-makanan", title: "Aliran Rantai Makanan", objective: "Mengurutkan aliran energi pada rantai makanan.", refs: ["S3"], sort: 2 },
    { id: IDS.topic4, key: "pengurai-keseimbangan", title: "Pengurai & Keseimbangan", objective: "Menjelaskan peran pengurai dan dampak gangguan rantai makanan.", refs: ["S4"], sort: 3 },
  ];
  for (const t of topics) {
    await sql`insert into topics (id, version_id, key, title, objective, source_refs, sort_order)
      values (${t.id}::uuid, ${IDS.version}::uuid, ${t.key}, ${t.title}, ${t.objective}, ${JSON.stringify(t.refs)}::jsonb, ${t.sort})
      on conflict (id) do update set title=excluded.title, objective=excluded.objective, source_refs=excluded.source_refs, sort_order=excluded.sort_order`;
  }
  for (const [pre, top] of [[IDS.topic1, IDS.topic2], [IDS.topic2, IDS.topic3], [IDS.topic3, IDS.topic4]] as const) {
    await sql`insert into topic_edges (version_id, prerequisite_topic_id, topic_id) values (${IDS.version}::uuid, ${pre}::uuid, ${top}::uuid)
      on conflict (version_id, prerequisite_topic_id, topic_id) do nothing`;
  }

  const nodes = [
    { id: IDS.node1, topicId: IDS.topic1, kind: "LESSON", title: "Pelajaran 1: Komponen Ekosistem", sort: 0, required: true,
      lessonBlocks: [
        { kind: "paragraph", text: "Ekosistem adalah kesatuan makhluk hidup dan lingkungannya yang saling memengaruhi.", sourceRefs: ["S1"] },
        { kind: "example", text: "Di kebun sekolah: rumput, belalang, cacing (biotik) berinteraksi dengan air, tanah, cahaya matahari (abiotik).", sourceRefs: ["S1"] },
        { kind: "callout", text: "Ingat: biotik = hidup, abiotik = tak hidup.", sourceRefs: ["S1"] },
      ] },
    { id: IDS.node2, topicId: IDS.topic2, kind: "PRACTICE", title: "Latihan 1-2: Ekosistem & Produsen", sort: 1, required: true, lessonBlocks: [] },
    { id: IDS.node3, topicId: IDS.topic3, kind: "PRACTICE", title: "Latihan 3: Rantai Makanan", sort: 2, required: true, lessonBlocks: [] },
    { id: IDS.node4, topicId: IDS.topic4, kind: "PRACTICE", title: "Latihan 4: Pengurai & Keseimbangan", sort: 3, required: true, lessonBlocks: [] },
    { id: IDS.node5, topicId: null, kind: "CHALLENGE", title: "Tantangan Akhir: Ekspedisi Ekosistem", sort: 4, required: true, lessonBlocks: [] },
  ];
  for (const n of nodes) {
    await sql`insert into nodes (id, version_id, topic_id, kind, title, sort_order, lesson_blocks, required)
      values (${n.id}::uuid, ${IDS.version}::uuid, ${n.topicId}::uuid, ${n.kind}, ${n.title}, ${n.sort}, ${JSON.stringify(n.lessonBlocks)}::jsonb, ${n.required})
      on conflict (id) do update set title=excluded.title, sort_order=excluded.sort_order, lesson_blocks=excluded.lesson_blocks, kind=excluded.kind, topic_id=excluded.topic_id, required=excluded.required`;
  }

  for (const item of items) {
    await sql`insert into items (id, version_id, topic_id, kind, public_payload, answer_payload, explanation, source_refs, canonical_hash, verification_status, difficulty, pool_kind)
      values (${item.id}::uuid, ${IDS.version}::uuid, ${item.topicId}::uuid, ${item.kind}, ${JSON.stringify(item.publicPayload)}::jsonb, ${JSON.stringify(item.answerPayload)}::jsonb, ${item.explanation}, ${JSON.stringify(item.sourceRefs)}::jsonb, ${hc(item.canonical)}, 'verified', ${item.difficulty}, ${item.poolKind})
      on conflict (id) do update set public_payload=excluded.public_payload, answer_payload=excluded.answer_payload, explanation=excluded.explanation, source_refs=excluded.source_refs, canonical_hash=excluded.canonical_hash, verification_status=excluded.verification_status, difficulty=excluded.difficulty, pool_kind=excluded.pool_kind, kind=excluded.kind, topic_id=excluded.topic_id`;
  }

  const nodeItems: Array<{ nodeId: string; itemId: string; sort: number }> = [
    { nodeId: IDS.node2, itemId: "10000001-0000-4000-8000-000000000001", sort: 0 },
    { nodeId: IDS.node2, itemId: "10000001-0000-4000-8000-000000000002", sort: 1 },
    { nodeId: IDS.node2, itemId: "10000002-0000-4000-8000-000000000001", sort: 2 },
    { nodeId: IDS.node2, itemId: "10000002-0000-4000-8000-000000000002", sort: 3 },
    { nodeId: IDS.node3, itemId: "10000003-0000-4000-8000-000000000001", sort: 0 },
    { nodeId: IDS.node3, itemId: "10000003-0000-4000-8000-000000000002", sort: 1 },
    { nodeId: IDS.node4, itemId: "10000004-0000-4000-8000-000000000001", sort: 0 },
    { nodeId: IDS.node4, itemId: "10000004-0000-4000-8000-000000000002", sort: 1 },
    { nodeId: IDS.node5, itemId: "10000005-0000-4000-8000-000000000001", sort: 0 },
    { nodeId: IDS.node5, itemId: "10000005-0000-4000-8000-000000000002", sort: 1 },
    { nodeId: IDS.node5, itemId: "10000005-0000-4000-8000-000000000003", sort: 2 },
    { nodeId: IDS.node5, itemId: "10000005-0000-4000-8000-000000000004", sort: 3 },
    { nodeId: IDS.node5, itemId: "10000005-0000-4000-8000-000000000005", sort: 4 },
    { nodeId: IDS.node5, itemId: "10000005-0000-4000-8000-000000000006", sort: 5 },
  ];
  for (const ni of nodeItems) {
    await sql`insert into node_items (version_id, node_id, item_id, sort_order) values (${IDS.version}::uuid, ${ni.nodeId}::uuid, ${ni.itemId}::uuid, ${ni.sort})
      on conflict (node_id, item_id) do update set sort_order=excluded.sort_order, version_id=excluded.version_id`;
  }

  await sql`insert into classrooms (id, owner_id, name, description, archived_at, created_at)
    values (${IDS.classroom}::uuid, ${teacherId}::uuid, 'Kelas VIII A - Demo', 'Kelas demo EduHub untuk IDN Fest (data sintetis).', null, now())
    on conflict (id) do update set name=excluded.name, description=excluded.description, archived_at=null`;

  for (const m of [{ userId: teacherId, role: "owner" }, { userId: naraId, role: "student" }, { userId: bimaId, role: "student" }]) {
    await sql`insert into class_memberships (classroom_id, user_id, role, joined_at, revoked_at)
      values (${IDS.classroom}::uuid, ${m.userId}::uuid, ${m.role}, now(), null)
      on conflict (classroom_id, user_id) do update set role=excluded.role, revoked_at=null`;
  }

  let inviteCode = "(pakai kode aktif yang sudah ada; jalankan dengan --rotate-invite untuk rotasi)";
  const activeInvites = await sql`select id from class_invites where classroom_id = ${IDS.classroom}::uuid and revoked_at is null limit 1`;
  if (activeInvites.length === 0 || ROTATE_INVITE) {
    if (activeInvites.length > 0 && ROTATE_INVITE) {
      await sql`update class_invites set revoked_at = now() where classroom_id = ${IDS.classroom}::uuid and revoked_at is null`;
    }
    inviteCode = `EDUHUB-${randomUUID().slice(0, 8).toUpperCase()}`;
    const inviteDigest = digestInviteCode(inviteCode);
    await sql`insert into class_invites (id, classroom_id, code_digest, expires_at, revoked_at, created_at)
      values (${randomUUID()}::uuid, ${IDS.classroom}::uuid, ${inviteDigest}, null, null, now())`;
  }

  await sql`insert into class_publications (id, classroom_id, version_id, published_by, published_at, archived_at)
    values (${IDS.publication}::uuid, ${IDS.classroom}::uuid, ${IDS.version}::uuid, ${teacherId}::uuid, now(), null)
    on conflict (id) do update set archived_at=null, published_by=excluded.published_by`;

  await sql`insert into learning_contexts (id, learner_id, version_id, publication_id, mode, started_at, completed_at)
    values (${IDS.naraContext}::uuid, ${naraId}::uuid, ${IDS.version}::uuid, ${IDS.publication}::uuid, 'classroom', now() - interval '2 days', null)
    on conflict (id) do update set completed_at=null`;

  await sql`insert into activity_sessions (id, context_id, node_id, recovery_id, state, created_at, submitted_at, answer_payload, score_num, score_den, request_key)
    values (${IDS.naraSession1}::uuid, ${IDS.naraContext}::uuid, ${IDS.node3}::uuid, null, 'finalized', now() - interval '2 days', now() - interval '2 days', ${JSON.stringify({ answers: [{ itemId: "10000003-0000-4000-8000-000000000001", optionId: "a" }] })}::jsonb, 1, 1, 'seed-nara-rantai-1')
    on conflict (id) do update set state='finalized', score_num=1, score_den=1, submitted_at=excluded.submitted_at`;
  await sql`insert into activity_item_results (session_id, item_id, submitted_answer, score_fraction, submitted_at)
    values (${IDS.naraSession1}::uuid, '10000003-0000-4000-8000-000000000001'::uuid, ${JSON.stringify({ optionId: "a" })}::jsonb, 1.0, now() - interval '2 days')
    on conflict (session_id, item_id) do update set score_fraction=excluded.score_fraction, submitted_answer=excluded.submitted_answer`;
  await sql`insert into activity_sessions (id, context_id, node_id, recovery_id, state, created_at, submitted_at, answer_payload, score_num, score_den, request_key)
    values (${IDS.naraSession2}::uuid, ${IDS.naraContext}::uuid, ${IDS.node3}::uuid, null, 'finalized', now() - interval '1 day', now() - interval '1 day', ${JSON.stringify({ answers: [{ itemId: "10000003-0000-4000-8000-000000000002", value: false }] })}::jsonb, 0, 1, 'seed-nara-rantai-2')
    on conflict (id) do update set state='finalized', score_num=0, score_den=1, submitted_at=excluded.submitted_at`;
  await sql`insert into activity_item_results (session_id, item_id, submitted_answer, score_fraction, submitted_at)
    values (${IDS.naraSession2}::uuid, '10000003-0000-4000-8000-000000000002'::uuid, ${JSON.stringify({ value: false })}::jsonb, 0.0, now() - interval '1 day')
    on conflict (session_id, item_id) do update set score_fraction=excluded.score_fraction, submitted_answer=excluded.submitted_answer`;

  await sql`insert into topic_evidence (context_id, topic_id, observed_count, correct_equiv, updated_at)
    values (${IDS.naraContext}::uuid, ${IDS.topic3}::uuid, 2, 1.0, now())
    on conflict (context_id, topic_id) do update set observed_count=excluded.observed_count, correct_equiv=excluded.correct_equiv, updated_at=now()`;
  await sql`insert into node_progress (context_id, node_id, first_completed_at, last_attempt_at, attempt_count)
    values (${IDS.naraContext}::uuid, ${IDS.node3}::uuid, null, now() - interval '1 day', 2)
    on conflict (context_id, node_id) do update set attempt_count=excluded.attempt_count, last_attempt_at=excluded.last_attempt_at`;

  const todayJakarta = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const [y,m,d] = todayJakarta.split("-").map(Number);
  const yesterdayJakarta = new Date(Date.UTC(y,m-1,d) - 86400000).toISOString().slice(0,10);
  await sql`insert into xp_ledger (id, user_id, context_id, event_key, amount, local_day, created_at)
    values (${randomUUID()}::uuid, ${naraId}::uuid, ${IDS.naraContext}::uuid, ${`seed:${naraId}:node:${IDS.node2}:first_completion`}, 10, ${yesterdayJakarta}::date, now() - interval '1 day')
    on conflict (user_id, event_key) do nothing`;
  await sql`insert into learning_days (user_id, local_date, first_event_at)
    select ${naraId}::uuid, ${yesterdayJakarta}::date, now() - interval '1 day'
    where exists (
      select 1 from xp_ledger where user_id = ${naraId}::uuid and event_key = ${`seed:${naraId}:node:${IDS.node2}:first_completion`}
    )
    on conflict (user_id, local_date) do nothing`;

  console.log("Seed selesai (idempoten).");
  console.log("Akun demo (password dari SEED_DEMO_PASSWORD):");
  console.log(`- Guru Rina : ${EMAILS.teacher} (teacher capability)`);
  console.log(`- Nara      : ${EMAILS.nara} (siswa, 2 observasi topik Rantai Makanan: 1 benar, 1 salah)`);
  console.log(`- Bima      : ${EMAILS.bima} (siswa, terdaftar tapi belum mulai)`);
  console.log(`- Outsider  : ${EMAILS.outsider} (bukan anggota kelas)`);
  console.log(`Kelas       : Kelas VIII A - Demo (${IDS.classroom})`);
  console.log(`Kode undang : ${inviteCode} (hanya ditampilkan sekarang; DB menyimpan digest)`);
  console.log(`Adventure   : ${IDS.adventure} / version ${IDS.version}`);
}

main().catch((err) => { console.error("Seed gagal:", err); process.exit(1); });
