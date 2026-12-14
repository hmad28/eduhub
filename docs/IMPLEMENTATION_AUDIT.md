# EduHub — Audit Implementasi Fase 0

**Tanggal audit:** 2026-12-13  
**Spesifikasi ditinjau:** `EDUHUB-HANDOFF.md`, `AGENTS.md`, `docs/00_PRODUCT_CONCEPT.md` hingga `docs/15_DECISIONS_OPEN_QUESTIONS.md`  
**Codebase eksisting yang diaudit:** `D:\Projects\UjianKu` (branch `main`, commit `0f400b4` — *"Pick unseen questions per student and add bank quality controls"*)  
**Workspace dokumentasi:** `D:\Projects\eduhub` (dokumen serah terima, aturan tim & spesifikasi; belum digabung dengan kode aplikasi UjianKu)  
**Kebijakan rahasia (secrets):** `.env.local` hanya diverifikasi keberadaannya di disk dan tidak pernah dibaca atau dicetak isinya.

---

## 1. Ringkasan Eksekutif

Repositori **UjianKu** yang ada (`D:\Projects\UjianKu`) merupakan aplikasi Next.js 16 + React 19 + Tailwind CSS 4 + Drizzle ORM + Neon PostgreSQL + NextAuth v5 + Gemini (`gemini-2.5-flash`) yang rapi dan ringkas. Proyek ini sudah memiliki banyak fondasi berharga yang dapat dipakai ulang langsung oleh EduHub: penilaian ujian di sisi server, kunci jawaban tersembunyi sebelum pengumpulan, penguncian submit tunggal atomik (`submitted_at`), tenggat waktu ujian otoritatif di server (`expires_at`), pembatasan permintaan berbasis database (`rate_limits`), ekstraksi teks PDF/DOCX/PPTX tanpa menyimpan file mentah (`materials`), verifikasi kunci jawaban AI secara buta, serta `question_bank` kurikulum yang dapat digunakan ulang dengan pemilihan soal belum terlihat yang merata per bab.

Namun, audit menemukan **enam hambatan dan konflik arsitektur kritis/tinggi** yang wajib ditangani sebelum atau pada Slice 0–1:

1. **Pemisahan workspace (Hambatan sebelum coding):** `D:\Projects\eduhub` saat ini hanya berisi dokumen handoff/spesifikasi, sementara repositori UjianKu asli berada di `D:\Projects\UjianKu` (termasuk 13 file lokal tidak terlacak di `scripts/*` yang harus dijaga).
2. **Driver DB belum mendukung transaksi interaktif:** `lib/db/index.ts` memakai `drizzle-orm/neon-http`, yang **tidak** mendukung transaksi interaktif maupun penguncian baris `FOR UPDATE SKIP LOCKED` yang dibutuhkan untuk klaim job persisten, pembekuan publikasi draft atomik, serta pencatatan aktivitas/XP/bukti secara konkuren.
3. **Kerentanan dependensi kritis:** `npm audit` melaporkan **25 kerentanan (5 kritis, 12 tinggi, 7 sedang, 1 rendah)**, termasuk celah kritis pada `next` (`16.0.10`), `next-auth` (`5.0.0-beta.30`), `@auth/core`, `@auth/drizzle-adapter`, dan `cross-spawn`, serta celah tinggi pada `drizzle-orm` (`0.45.1`).
4. **Bug penilaian 0-essay & ketergantungan `sessionStorage`:** `lib/exam/grading.ts` mengunci bobot `70% PG / 30% Essay` bahkan ketika `soalEssay.length === 0` (membuat skor maksimal diam-diam mentok di 70), `app/exam/start/page.tsx` mengasumsikan soal essay selalu ada, dan ujian aktif hanya disimpan di `sessionStorage` (belum ada endpoint `GET /api/exams/[id]` untuk memuat ulang ujian aktif).
5. **Bug ekstraksi XML DOCX/PPTX & hilangnya segmentasi sumber:** `lib/exam/material.ts:54` memiliki bug escape regex (`\s` di dalam template string JS berubah menjadi huruf `s` literal), sehingga teks XML beratribut seperti `<w:t xml:space="preserve">` diam-diam terbuang. Ekstraksi juga memotong teks diam-diam di 40.000 karakter dan menghilangkan nomor halaman/slide yang diperlukan untuk `sourceRefs`.
6. **Celah baseline build, lint & hosting:** `npm run build` default gagal di Windows karena error TLS Turbopack saat mengambil Google Font `Caveat` (lulus dengan `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1`); `npm run lint` polos macet (>100 detik) karena `eslint.config.mjs` tidak mengabaikan folder lokal `materi/`, `downloads/`, `data/`, dan `scripts/`; serta belum ada `vercel.json`, cron, atau worker untuk menjalankan job AI bertahap secara persisten.

---

## 2. Daftar File yang Diperiksa

### Dokumentasi (`D:\Projects\eduhub`)
- `README.md`, `EDUHUB-HANDOFF.md`, `AGENTS.md`, `CLAUDE.md`, `docs/TEAM_WORKFLOW.md`
- `docs/00_PRODUCT_CONCEPT.md` hingga `docs/15_DECISIONS_OPEN_QUESTIONS.md` (seluruh 16 dokumen dibaca berurutan)

### Codebase Eksisting (`D:\Projects\UjianKu`)
- **Konfigurasi & root:** `package.json`, `package-lock.json` (verifikasi versi eksak), `README.md`, `.env.example`, `.gitignore`, `next.config.ts`, `drizzle.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `proxy.ts`, `public/manifest.json`
- **Database & migrasi:** `lib/db/index.ts`, `lib/db/schema.ts`, `lib/db/migrations/0000_clever_tempest.sql` hingga `0005_question_bank_quality.sql`, `lib/db/migrations/meta/_journal.json`
- **Pustaka inti:** `lib/auth.ts`, `lib/gemini.ts`, `lib/rate-limit.ts`, `lib/prompts.ts`, `lib/constants.ts`, `lib/metadata.ts`, `lib/utils.ts`
- **Mesin ujian:** `lib/exam/ai-json.ts`, `lib/exam/bank.ts`, `lib/exam/generate.ts`, `lib/exam/grading.ts`, `lib/exam/kurikulum.ts`, `lib/exam/material.ts`, `lib/exam/review.ts`, `lib/exam/select.ts`, `lib/exam/stats.ts`, `lib/exam/store.ts`
- **Rute API (semua 8 rute):** `app/api/auth/[...nextauth]/route.ts`, `app/api/auth/register/route.ts`, `app/api/generate-questions/route.ts`, `app/api/exams/[id]/submit/route.ts`, `app/api/exams/[id]/retake/route.ts`, `app/api/results/[id]/route.ts`, `app/api/upload/route.ts`, `app/api/user/stats/route.ts`
- **Halaman & layout:** `app/layout.tsx`, `app/globals.css`, `app/page.tsx`, `app/dashboard/page.tsx`, `app/login/page.tsx`, `app/register/page.tsx`, `app/error.tsx`, `app/not-found.tsx`, `app/sitemap.ts`, `app/exam/setup/page.tsx`, `app/exam/setup/layout.tsx`, `app/exam/start/page.tsx`, `app/exam/start/layout.tsx`, `app/exam/result/page.tsx`, `app/exam/result/layout.tsx`
- **Hooks, tipe & komponen:** `hooks/useExamStore.ts`, `hooks/useGenerateExam.ts`, `hooks/useTimer.ts`, `types/index.ts`, `types/next-auth.d.ts`, `types/result.ts`, `components/home/LandingPage.tsx`, `components/auth/*`, `components/exam/*`, `components/result/*`, `components/ui/*`, `components/ErrorBoundary.tsx`, `components/providers/SessionProvider.tsx`
- **Tes & skrip:** `tests/select.test.ts`, `scripts/verify-bank.mjs`
- **Status Git:** Branch `main` di commit `0f400b4` dengan 13 file/folder lokal tidak terlacak di bawah `scripts/` (`batch-generate-all.ts`, `batch_generator.py`, `curriculum_topics.py`, `generate_bank_*.py`, `generators/`, `import-bank.*`, `test-models.ts`, `test_pipeline.py`, `validate-bank.py`). Tidak ada satu pun yang diubah.

---

## 3. Hasil Verifikasi Baseline (`D:\Projects\UjianKu`)

Toolchain lokal: Node `v24.11.1`, npm `11.6.2` (lockfile menggunakan `package-lock.json` -> `npm` adalah package manager proyek).

| Pemeriksaan | Perintah Eksak | Hasil | Rincian |
|---|---|---|---|
| Unit test | `npm test` (`node --test tests/*.test.ts`) | **LULUS** (exit 0) | 12/12 lulus dalam 173,6ms (hanya `tests/select.test.ts`). Muncul peringatan `MODULE_TYPELESS_PACKAGE_JSON`. Belum ada tes DB, API, auth, penilaian, materi, atau UI. |
| Typecheck | `npx tsc --noEmit` | **LULUS** (exit 0) | Nol error TypeScript (`strict: true`). |
| Lint (default) | `npm run lint` (`eslint`) | **MACET / DIBATALKAN** | Berjalan >100 detik tanpa selesai karena `eslint.config.mjs` tidak mengabaikan `materi/`, `downloads/`, `data/`, dan `scripts/`. |
| Lint (kode aplikasi) | `npx eslint app components hooks lib types tests proxy.ts` | **LULUS** (exit 0) | 0 error, 0 peringatan dalam 35 detik. |
| Build produksi (default) | `npm run build` (`next build`) | **GAGAL** (exit 1) | Error TLS Turbopack saat mengambil font `Caveat` dari Google Fonts di `components/home/LandingPage.tsx`. |
| Build produksi (TLS sistem) | `NEXT_TURBOPACK_EXPERIMENTAL_USE_SYSTEM_TLS_CERTS=1 npm run build` | **LULUS** (exit 0) | Kompilasi 19,3 detik, 13/13 halaman statis terbangun dalam 2,6 detik. Muncul peringatan data `baseline-browser-mapping` kedaluwarsa. |
| Audit dependensi | `npm audit --json` | **GAGAL (25 CVE)** | **5 kritis**, **12 tinggi**, **7 sedang**, **1 rendah** (semuanya memiliki status `fixAvailable`). |
| Integrasi / E2E / Staging | N/A | **BELUM DIJALANKAN** | Belum ada suite integrasi/E2E maupun database staging. |

### Versi Paket Terpasang Terverifikasi (dari `package-lock.json`)
- `next`: `16.0.10` | `react` / `react-dom`: `19.2.3` | `typescript`: `5.9.3` | `tailwindcss`: `4.1.17`
- `drizzle-orm`: `0.45.1` | `drizzle-kit`: `0.31.8` | `@neondatabase/serverless`: `1.0.2`
- `next-auth`: `5.0.0-beta.30` | `@auth/drizzle-adapter`: `1.11.1` | `bcryptjs`: `3.0.3`
- `@google/generative-ai`: `0.24.1` | `unpdf`: `2.2.1` | `jszip`: `3.10.2`
- `framer-motion`: `12.23.26` | `lucide-react`: `0.559.0` | `eslint`: `9.39.1`
- **Belum terpasang:** `zod` (hanya transitif), `vitest`, `@playwright/test`, `ws`.

---

## 4. Pemetaan Arsitektur & Skema Saat Ini (AS-IS)

### 4.1 Tabel Database (`lib/db/schema.ts`, migrasi `0000`–`0005`)

Seluruh ID memakai `uuid` (`defaultRandom()`), timestamp memakai `timestamp` tanpa zona waktu, dan kolom terstruktur memakai `json` (bukan `jsonb`).

| Tabel | PK & Kolom Penting | Kepemilikan / Batasan | Catatan |
|---|---|---|---|
| `users` | `id (uuid)`, `name`, `email (unique)`, `email_verified`, `image`, `password`, `role (default 'user')`, `created_at`, `updated_at` | Kompatibel NextAuth DrizzleAdapter | `role` belum dipakai di kode aplikasi; password di-hash bcrypt cost 12. |
| `accounts`, `sessions`, `verification_tokens` | Tabel standar adapter Auth.js (`user_id` FK cascade) | `session.strategy = "jwt"` | `sessions` dan `verification_tokens` belum dipakai runtime karena strategi JWT. |
| `exams` | `id (uuid)`, `user_id (nullable, set null)`, `jenjang`, `kelas`, `semester`, `mata_pelajaran`, `soal_pg (json)`, `soal_essay (json)`, `uploaded_file_url`, `durasi_menit`, `expires_at`, `submitted_at`, `retake_of_exam_id`, `created_at` | Pemilik jika `user_id` terisi; bearer-UUID tamu jika `user_id` null | Menyimpan snapshot lengkap (termasuk kunci jawaban). `submitted_at` menjadi kunci submit tunggal atomik (`WHERE submitted_at IS NULL`). |
| `exam_results` | `id (uuid)`, `exam_id (cascade)`, `user_id (nullable, set null)`, `jawaban_pg`, `jawaban_essay`, `nilai_pg`, `nilai_essay`, `nilai_total`, `benar_pg`, `salah_pg`, `status`, `penilaian_detail`, `pembahasan`, `waktu_mulai`, `waktu_selesai`, `durasi_menit`, `created_at` | Dibaca pemilik lewat `GET /api/results/[id]` | **Belum ada constraint `UNIQUE(exam_id)`.** Tamu tidak bisa membuka ulang hasil lama setelah keluar dari `sessionStorage`. |
| `rate_limits` | `PK(key, window_start)`, `count` | Upsert jendela tetap di DB | Dipakai untuk generate/submit/retake/upload/register/loginPerEmail + batas global generate. |
| `materials` | `id (uuid)`, `user_id (cascade)`, `file_name`, `text_content`, `char_count`, `created_at` | Ketat per pemilik | File mentah **tidak** disimpan. Belum ada endpoint `GET` daftar maupun `DELETE`. |
| `question_bank` | `id (uuid)`, `jenjang`, `kelas`, `semester`, `mapel_id`, `tipe`, `fingerprint`, `soal (json)`, `use_count`, `aktif`, `bab`, `catatan`, `verified_at`, `created_at` | Unik `(jenjang, kelas, semester, mapel_id, tipe, fingerprint)` | **Bank soal reusable sudah ada** (didukung 228 file JSONL lokal + `data/kurikulum.json`), namun ruang lingkupnya mata pelajaran kurikulum Kemendikdasmen, bukan dokumen unggahan kustom. |

### 4.2 Rute API & Kontrak Saat Ini

Seluruh endpoint lama mengembalikan `{ success: true, data }` saat sukses dan `{ error: string }` saat gagal.

| Rute | Auth & Rate Limit | Perilaku & Batasan Aktual |
|---|---|---|
| `GET/POST /api/auth/[...nextauth]` | Publik; `loginPerEmail` (10 / 15 menit) di `Credentials.authorize` | Google OAuth + Credentials JWT. `session.user.id` diisi di callback JWT. Belum ada rate limit per IP untuk login password. |
| `POST /api/auth/register` | IP tamu (5 / jam) | Validasi regex email + password 6–72 karakter. Mengembalikan 400 `"Email sudah terdaftar"` bila duplikat (sinyal enumerasi akun). |
| `POST /api/upload` | Wajib login; user (10 / jam) | Multipart `file` <= 10MB, PDF/DOCX/PPTX, ekstrak teks ke tabel `materials`. Mengembalikan `{ materialId, fileName, charCount }`. |
| `POST /api/generate-questions` | IP tamu (3/jam) atau User (10/jam) + Global (150/jam saat panggil AI); `maxDuration = 120` | Jika tanpa `materialId` dan `question_bank` punya >= `2x` jumlah diminta, dilayani dari bank lewat `selectQuestions` (hindari 30 ujian terakhir siswa). Selain itu panggil Gemini paralel + deduplikasi Jaccard + verifikasi kunci buta + pemerataan opsi A-E, lalu simpan soal kurikulum ke bank. Selalu mewajibkan `MIN_SOAL_PG=10`, `MIN_SOAL_ESSAY=2`. Mengembalikan `PublicExam` (tanpa kunci). |
| `POST /api/exams/[id]/submit` | Tamu (10/jam) atau User (20/jam); `maxDuration = 120` | Cek `findAccessibleExam` dan `expiresAt + 2 menit grace` (410 jika lewat). Klaim atomik `submitted_at` (409 jika sudah dikumpulkan). Nilai PG deterministik dan essay lewat Gemini (lepas `submitted_at` bila gagal). Buat pembahasan AI (`generateReview`), simpan `exam_results`, kembalikan hasil lengkap + kunci. |
| `POST /api/exams/[id]/retake` | Tamu (10/jam) atau User (20/jam) | Wajib `source.submittedAt != null` (409 jika belum). Salin persis `soalPG`/`soalEssay` ke baris `exams` baru dengan tenggat baru. |
| `GET /api/results/[id]` | Wajib login; khusus pemilik | Validasi UUID, kembalikan hasil/pembahasan/ujian lengkap untuk `exam_results.user_id = session.user.id`. |
| `GET /api/user/stats` | Wajib login | Kembalikan `getUserStats(userId, 5)` (total, tingkat kelulusan, rata-rata per mapel, 5 terakhir). |

### 4.3 Perilaku Auth, Proxy, Timer & Riwayat Soal
- **Proxy (`proxy.ts`):** Proxy Next.js 16 membungkus `auth()`, mengarahkan pengguna yang sudah login dari `/login` dan `/register` ke `/dashboard`, serta mengarahkan pengguna belum login dari `/dashboard/:path*` ke `/login`.
- **Timer (`hooks/useTimer.ts` & `lib/exam/store.ts`):** Server menghitung `expiresAt = now + calculateDuration(pg, essay)` (min 30 menit, maks 180 menit). Klien menghitung mundur dari `expiresAt` server tiap detik (refresh tidak menambah waktu) dan auto-submit saat habis. Server menolak submit lewat `expiresAt + 2 menit` dengan status `410` tanpa auto-finalisasi.
- **Riwayat soal:** `lib/exam/bank.ts:seenBy()` memindai 30 ujian terakhir siswa pada ruang lingkup `(jenjang, kelas, semester, mataPelajaran)` yang sama dan membuat hash SHA-1 (`fingerprint`) pada `pertanyaan` agar `selectQuestions` memprioritaskan soal yang belum pernah dilihat, lalu yang paling lama dilihat, seimbang antar bab (`bab`).

---

## 5. Peta Penggunaan Ulang (Reuse Map)

| Komponen / Kemampuan | Lokasi AS-IS | Strategi | Penyesuaian yang Diperlukan |
|---|---|---|---|
| Auth & sesi | `lib/auth.ts`, `app/api/auth/*`, `components/auth/*` | **Pakai ulang + perkuat** | Tambah kueri kapabilitas DB (`user_capabilities`), rate limit IP pada login, perbaiki penanganan duplikat register, dukung redirect pasca-login ke `/learn` (sambil menjaga `/dashboard` tetap aktif). |
| Postgres + Drizzle ORM | `lib/db/index.ts`, `lib/db/schema.ts`, `drizzle.config.ts` | **Pakai ulang + perluas** | Pertahankan tabel lama utuh; tambah klien Neon WebSocket `Pool` transaksional (`drizzle-orm/neon-serverless`) untuk alur atomik EduHub bersama migrasi aditif (`0006+`). |
| Rate limiting | `lib/rate-limit.ts`, tabel `rate_limits` | **Pakai ulang + perluas** | Tambah batas aksi EduHub (`adventureGenerate`, `classJoin`, `activitySubmit`, `issueReport`, `loginPerIp`); ganti pembersihan fire-and-forget dengan pembersihan terukur. |
| Ekstraksi materi | `lib/exam/material.ts`, `app/api/upload/route.ts`, tabel `materials` | **Pakai ulang setelah perbaikan bug** | Perbaiki bug regex XML `\s` (`\\s`), pasang batas byte dekompresi nyata, bersihkan karakter kontrol, simpan segmen halaman/slide (`extractMaterialSegments`), tampilkan peringatan pemotongan teks secara jujur, tambah endpoint `GET`/`DELETE` materi. |
| Klien Gemini & parse JSON | `lib/gemini.ts`, `lib/exam/ai-json.ts`, `lib/exam/generate.ts` | **Pakai ulang lewat adapter** | Bungkus di `lib/ai/` dengan versi prompt/skema, validasi Zod ketat, retry backoff terukur, logging token/latensi (tanpa isi materi mentah), dan `verification_status` eksplisit (jangan pernah meloloskan item gagal verifikasi diam-diam). Tinjau kebijakan rotasi multi-key bersama owner. |
| Mesin penilaian | `lib/exam/store.ts`, `lib/exam/grading.ts`, `lib/exam/review.ts`, `/api/exams/*` | **Pertahankan klasik + tambah adapter** | Biarkan rute UjianKu klasik utuh. Tambah adapter `lib/assessment/` untuk: (a) penilaian mini-game deterministik (PG, Benar/Salah, Menjodohkan) berumpan-balik instan; (b) Tantangan Akhir berisi soal tetap yang terhubung ke `exams` lewat `createFixedChallengeExam()` dengan perbaikan skor 100% PG saat 0 essay, durasi fleksibel (5–20 menit), hidrasi server `GET`, dan rekonsiliasi progres idempoten. |
| Bank soal & kurikulum | `question_bank`, `lib/exam/bank.ts`, `lib/exam/select.ts`, `data/kurikulum.json` | **Pertahankan untuk klasik + bantu saran topik** | Pertahankan penuh untuk UjianKu klasik. Petualangan EduHub menyimpan `items` per `adventure_version` sendiri (agar mendukung dokumen kustom, edit guru, dan versi permanen). `data/kurikulum.json` dapat dipakai opsional untuk preset topik. |
| UI & primitif gaya | Tailwind 4 (`app/globals.css`), `lucide-react`, `framer-motion`, `lib/utils.ts` | **Perluas dengan design system EduHub** | Pertahankan kelas utilitas lama agar `/exam/*` & `/dashboard` tidak rusak. Tambah token semantik EduHub (`--eduhub-*`), dukungan `prefers-reduced-motion`, perbaiki kunci zoom di `app/layout.tsx`, bangun primitif `components/eduhub/*` dan aset SVG original (`public/eduhub/`). |

---

## 6. Konflik Terhadap Spesifikasi (`docs/00`–`15`)

| ID | Referensi Dok | Ekspektasi Spesifikasi | Temuan Aktual di UjianKu | Rencana Penyelesaian |
|---|---|---|---|---|
| C01 | `EDUHUB-HANDOFF.md`, `AGENTS.md` | Dokumen EduHub berada di dalam repo UjianKu | `D:\Projects\eduhub` baru berisi dokumen; repo UjianKu ada di `D:\Projects\UjianKu` | Konfirmasi strategi penggabungan repo bersama owner sebelum Slice 0 (lihat Bagian 10). |
| C02 | `08_ARCHITECTURE.md`, `09_DATABASE.md`, `10_API_CONTRACTS.md` | Transaksi DB interaktif dengan row lock (`FOR UPDATE SKIP LOCKED`) | `lib/db/index.ts` memakai `drizzle-orm/neon-http` (HTTP stateless; tanpa transaksi interaktif / row lock) | Tambah klien `drizzle-orm/neon-serverless` `Pool` (`dbTx`) untuk operasi transaksional; verifikasi di Neon/Postgres pada Slice 0–1. |
| C03 | `08_ARCHITECTURE.md`, `03_PRD.md` (FR-08) | Tantangan Akhir pakai ulang mesin UjianKu dengan 6–10 soal terverifikasi dan tanpa penilaian essay AI di kelas P0 | `gradeExam` mengunci `70% PG + 30% Essay` (mentok skor 70 saat 0 essay); `createExam` mematok durasi min 30 menit; `generate-questions` wajib >=10 PG & >=2 Essay; `/exam/start` bergantung pada `sessionStorage` dan mengasumsikan essay ada | Buat `lib/assessment/challenge-adapter.ts` + shell/player Tantangan Akhir dengan bobot dinamis saat `soalEssay.length === 0`, hidrasi server, dan rekonsiliasi idempoten ke `learning_contexts`. Biarkan alur ujian klasik utuh. |
| C04 | `07_AI_ADAPTIVE_ENGINE.md` | Jangan memotong sumber >40rb karakter diam-diam; simpan segmen halaman/slide untuk `sourceRefs`; jangan lolosi item belum terverifikasi diam-diam | `material.ts` memotong diam-diam di 40rb karakter, menyatukan halaman PDF jadi satu string, dan punya bug regex yang membuang `<w:t xml:space="preserve">`; `generate.ts` meloloskan chunk belum terverifikasi saat verifikasi error | Perbaiki regex XML `material.ts` dan tambah ekstraksi bersegmen (`source_snapshots.segments`) + metadata pemotongan eksplisit. Di pipeline EduHub, tandai status `verified`/`flagged`/`unverified` secara tegas dan blokir terbit jika ada item tidak valid. |
| C05 | `07_AI_ADAPTIVE_ENGINE.md`, `08_ARCHITECTURE.md` | Dilarang rotasi API key tidak terkendali untuk mengakali kuota penyedia | `lib/gemini.ts` merotasi `GEMINI_API_KEY_1..3` bergantian di memori | Konfirmasi kebijakan kunci ke owner (Q11); default ke kunci utama atau konfigurasi resmi yang diizinkan + kuota ketat per pengguna & global di DB. |
| C06 | `08_ARCHITECTURE.md`, `15_DECISIONS` (Q04) | Job generate persisten di DB yang dieksekusi worker/scheduler terautentikasi; tanpa *fire-and-forget* | Belum ada worker, cron, atau `vercel.json`; generate lama berjalan sinkron inline (`maxDuration = 120`) | Implementasikan tabel `generation_jobs` + lease token + `POST /api/internal/jobs/run` (dilindungi secret) + bounded stage-stepping runner agar lokal maupun serverless berjalan tanpa janji background palsu. Verifikasi paket hosting bersama owner. |
| C07 | `09_DATABASE.md` | `timestamptz`, `jsonb`, `user_capabilities`, constraint unik | Tabel lama memakai `uuid`, `timestamp` (tanpa TZ), `json`, `users.role`, dan `exam_results` belum punya `UNIQUE(exam_id)` | Pertahankan tabel lama demi kompatibilitas; semua tabel baru EduHub memakai FK `uuid` yang cocok dengan `users.id`/`materials.id`/`exams.id`, `timestamptz`, `jsonb`, serta constraint unik/check ketat. |
| C08 | `10_API_CONTRACTS.md` | Amplop respons `{ data }` dan `{ error: { code, message, requestId, fieldErrors } }` | Rute lama mengembalikan `{ success: true, data }` dan `{ error: string }` | Pertahankan rute lama tetap backward-compatible; gunakan amplop `10_API_CONTRACTS.md` konsisten di seluruh rute API baru EduHub. |
| C09 | `04_UX_FLOWS.md`, `05_DESIGN_SYSTEM.md`, `03_PRD.md` (FR-01) | Klaim jujur, nol tombol mati, pinch-zoom aktif, reduced motion dihormati, `next/font` | `LandingPage.tsx` mengklaim `"< 5s Generate AI"` & punya deskripsi terpotong `"..."`; `/exam/result` punya tombol filter & buka-semua mati; `app/layout.tsx` mematikan pinch-zoom; `globals.css` memblokir render dengan 5 Google Fonts via CSS `@import` tanpa reduced motion; `public/manifest.json` tidak valid JSON karena komentar | Ganti landing page dengan pengalaman EduHub jujur (dengan tautan jelas ke UjianKu klasik), perbaiki viewport `app/layout.tsx` & `manifest.json`, pindah font ke `next/font`/lokal aman, hormati `prefers-reduced-motion`, dan perbaiki/catat kontrol mati di halaman klasik. |
| C10 | `04_UX_FLOWS.md` | Beranda default siswa login adalah `/learn`; guru bisa pindah ke `/teacher`; `/dashboard` klasik tetap dapat diakses | `proxy.ts`, `LoginForm.tsx`, dan `RegisterForm.tsx` mengunci redirect ke `/dashboard` | Ubah redirect pasca-login default ke `/learn` (dengan validasi path internal `?next=` aman), lindungi `/learn/:path*`, `/teacher/:path*`, `/settings`, dan `/dashboard/:path*` di `proxy.ts`, serta jaga `/dashboard` tetap aktif dan mudah dijangkau. |

---

## 7. Celah Keamanan, Privasi & Utang Teknis

### Kritis / Tinggi
1. **25 kerentanan npm (5 kritis, 12 tinggi):** `next` (`16.0.10`), `next-auth` (`5.0.0-beta.30`), `@auth/core`, `@auth/drizzle-adapter`, `cross-spawn`, `drizzle-orm` (`0.45.1`), dll. Wajib di-patch sebelum staging/demo.
2. **Belum ada header keamanan / CSP:** `next.config.ts` belum mengatur `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, atau `frame-ancestors`.
3. **Belum ada `Cache-Control: private, no-store` pada endpoint sensitif:** Endpoint terautentikasi (`/api/results/[id]`, `/api/user/stats`, serta seluruh endpoint pribadi/draft/progres EduHub) wajib memakai `no-store` eksplisit.
4. **Kepercayaan metadata ukuran ZIP di `lib/exam/material.ts:65`:** Membaca `_data.uncompressedSize` mempercayai header direktori pusat ZIP (bisa dipalsukan pada zip bomb) tanpa penghitungan byte dekompresi aktual dan timeout.
5. **Belum ada rate limit per IP pada login password (`lib/auth.ts`):** Hanya membatasi `login:${email}`, memungkinkan *password spraying* lintas akun dari satu IP.
6. **Belum terpasang library validasi skema (`zod`):** Handler API masih mengandalkan cek `typeof` manual dan tidak menolak field asing maupun memvalidasi struktur JSON AI secara mendalam.

### Sedang / Rendah
7. **Error 500 akibat cast UUID tidak tervalidasi:** `POST /api/generate-questions` memasukkan `materialId` mentah langsung ke kueri kolom `uuid` Postgres.
8. **Enumerasi email & race condition saat registrasi:** `POST /api/auth/register` membocorkan apakah email sudah terdaftar (`"Email sudah terdaftar"`) dan belum menangani error duplikat unik (`23505`).
9. **Belum ada `UNIQUE(exam_id)` di `exam_results` & retry submit non-idempoten:** Jika koneksi putus setelah insert DB, retry mendapat `409` alih-alih hasil tersimpan.
10. **Bug aksesibilitas & kebersihan proyek:** `userScalable: false` / `maximumScale: 1` di `app/layout.tsx`; komentar JSON tidak valid di `public/manifest.json`; tombol filter & buka-semua mati di `app/exam/result/page.tsx`; `eslint.config.mjs` tidak mengabaikan `materi/`, `downloads/`, `data/`, `scripts/`; pembersihan `rate_limits` tidak ditunggu (*fire-and-forget*) di `lib/rate-limit.ts:54-58`.
11. **Belum ada kontrol privasi/penghapusan (`FR-18`):** Belum ada UI/API untuk melihat/menghapus materi unggahan, menghapus petualangan pribadi, mengatur preferensi gerak/suara, atau menampilkan pemberitahuan penggunaan AI/data.
12. **Nol celah sink XSS ditemukan:** Grep statis pada `app/`, `components/`, `lib/` mengonfirmasi nol pemakaian `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, atau `new Function`. Pertahankan invarian ini secara mutlak untuk semua konten AI.

---

## 8. Rencana Migrasi Data (Aditif, Nol Destruktif)

Seluruh migrasi bersifat **aditif murni** (mulai `0006_eduhub_*.sql` di `lib/db/migrations/`), menjaga utuh seluruh data eksisting pada `users`, `accounts`, `sessions`, `exams`, `exam_results`, `rate_limits`, `materials`, dan `question_bank`.

### Strategi Migrasi
1. **Keamanan pra-migrasi:** Ambil snapshot/branch DB Neon (atau Postgres tes lokal) sebelum menjalankan migrasi. Jangan pernah menguji migrasi langsung di data produksi.
2. **Kompatibilitas tipe:**
   - Foreign key ke `users.id`, `materials.id`, `exams.id` memakai `uuid`.
   - Primary key baru EduHub memakai `uuid default gen_random_uuid()`.
   - Timestamp memakai `timestamp with time zone` (`timestamptz`); tanggal kalender streak memakai `date`.
   - Payload terstruktur (`segments`, `lesson_blocks`, `public_payload`, `answer_payload`, `source_refs`, `intermediate`, `metadata_safe`) memakai `jsonb`.
3. **Rencana tabel aditif (sesuai `09_DATABASE.md`, dikelompokkan per slice):**
   - **Migrasi `0006` (Fondasi & Otorisasi):** `user_capabilities` (`PK(user_id, capability)`), `user_preferences` (`PK(user_id)`, default timezone `'Asia/Jakarta'`, `reduced_motion`, `sound_enabled`), `source_snapshots`, `generation_jobs` (`UNIQUE(actor_id, request_key)` dan `INDEX(state, next_run_at)`), `audit_events`.
   - **Migrasi `0007` (Petualangan & Konten):** `adventures`, `adventure_versions` (`UNIQUE(adventure_id, version_no)`), `topics` (`UNIQUE(version_id, key)`), `topic_edges` (pasangan unik), `nodes` (`UNIQUE(version_id, sort_order)`), `items` (`UNIQUE(version_id, canonical_hash)`), `node_items` (`PK(node_id, item_id)`), `issue_reports`.
   - **Migrasi `0008` (Konteks, Sesi, Bukti & Hadiah):** `classrooms`, `class_invites` (`UNIQUE(code_digest)`), `class_memberships` (`PK(classroom_id, user_id)`), `class_publications`, `learning_contexts` (unik parsial `(learner_id, version_id) WHERE publication_id IS NULL` + unik `(learner_id, publication_id) WHERE publication_id IS NOT NULL` + `CHECK` pada `mode`), `activity_sessions` (unik `(context_id, request_key)` dan `legacy_exam_id` nullable FK ke `exams.id`), `activity_item_results` (`PK(session_id, item_id)`), `node_progress` (`PK(context_id, node_id)`), `topic_evidence` (`PK(context_id, topic_id)`), `recovery_missions`, `xp_ledger` (`UNIQUE(user_id, event_key)`), `learning_days` (`PK(user_id, local_date)`).
4. **Integritas lintas versi:** Tegakkan invarian versi yang sama lewat composite FK di mana praktis (misal target unik `(version_id, id)` pada `topics`, `nodes`, `items` yang dirujuk `topic_edges`, `node_items`, `nodes`) ditambah pemeriksaan transaksional dan tes integrasi.
5. **Strategi rollback:** Rollback lewat feature flag (`EDUHUB_GENERATION_ENABLED=false`, `EDUHUB_TEACHER_MODE_ENABLED=false`) dan revert kode aplikasi; pertahankan tabel aditif agar tidak ada data pengguna yang terhapus.

---

## 9. Rencana Implementasi P0 Terprioritas (Slice Vertikal)

Mengikuti `AGENTS.md`, `02_SCOPE.md`, `03_PRD.md`, `13_ROADMAP_COMPETITION.md`, dan pembagian tim di `docs/TEAM_WORKFLOW.md`, pengembangan berjalan dalam enam slice vertikal yang dapat diverifikasi. Setiap slice wajib lulus typecheck, lint, test, dan build sebelum lanjut.

| Slice | Gate | Kebutuhan (`03_PRD`) | Ruang Lingkup & Luaran | Verifikasi Kunci (`12_TESTING_RELEASE`) |
|---|---|---|---|---|
| **Slice 0: Persiapan Repo & Baseline Keamanan** | G0 | Setup / kebersihan | Gabung codebase UjianKu (sesuai pilihan owner), patch CVE kritis/tinggi, perbaiki ignore `eslint.config.mjs`, `public/manifest.json`, kunci zoom `app/layout.tsx`, font TLS/next-font, pasang `zod`, header keamanan `next.config.ts`, klien Neon `Pool` (`dbTx`), perbaiki regex XML `material.ts` + ekstraksi bersegmen + transparansi pemotongan, tambah feature flag & `.env.example`. | `npm test`, `npm run lint`, `npm run build`, smoke klasik `/exam/*` (`T01`, `T02`, `T04`). |
| **Slice 1: Fondasi, Token Desain & Data Demo** | G0→G1 | FR-01, FR-02, FR-16, FR-18 (parsial) | Token desain EduHub (`05_DESIGN_SYSTEM.md`), CSS reduced-motion, aset SVG original karakter pendamping & jalur belajar universal, Landing (`/`) jujur + tautan UjianKu klasik, proteksi rute `proxy.ts` + cek DB `user_capabilities`, migrasi `0006`–`0008`, `GET`/`DELETE` materi, `/settings`, seed demo (`14_CONTENT_DEMO.md`: Guru Rina, Nara, Bima, Outsider, contoh petualangan belajar). | `T23`, `T24`, `T26`, tes unit kapabilitas & IDOR, tes migrasi di DB bersih. |
| **Slice 2: Generate Petualangan AI & Peta Pribadi** | G1 | FR-03, FR-04, FR-05, FR-06, FR-17 | State machine `generation_jobs` + lease/retry/cancel + `POST /api/internal/jobs/run` + stage runner, pipeline terstruktur Gemini (`lib/ai/`: DAG topik → pelajaran → latihan PG/Benar-Salah/Menjodohkan + tantangan + cadangan pemulihan → validasi Zod + verifikasi buta + cek `sourceRefs`), `/learn`, `/learn/new`, `/learn/generations/[id]`, pratinjau/edit/lapor draft & aktivasi permanen (`/learn/adventures/[id]` peta SVG+HTML + daftar aksesibel). | `T04`–`T08`, `T22`, `T27` dengan adapter Gemini palsu + 1 smoke test live beranggaran. |
| **Slice 3: Player Interaktif, Penilaian & Pemulihan Adaptif** | G2 | FR-07, FR-08, FR-09, FR-10 | Player fokus (`/learn/adventures/[id]/play/[nodeId]`) untuk Pelajaran, PG, Benar/Salah, dan Menjodohkan klik/keyboard; DTO publik ketat (nol kebocoran kunci sebelum submit); `POST /api/activities/:id/submit` transaksional idempoten (skor, umpan balik, `node_progress`, `topic_evidence`, `xp_ledger`, streak `learning_days` zona waktu lokal); mesin pemulihan deterministik (`>=3 item & <60%` disarankan tinjau ulang, opsional setelah salah, pilih cadangan belum dilihat, fallback pelajaran); adapter Tantangan Akhir UjianKu (perbaikan 0-essay 100% PG, tenggat server & submit tunggal, rekonsiliasi idempoten); `/learn/adventures/[id]/results`. | `T01`–`T03`, `T09`–`T14`, uji submit konkuren & inspeksi kebocoran kunci. |
| **Slice 4: Teacher Studio Ringan & Alur Kelas** | G3 | FR-11, FR-12, FR-13, FR-14, FR-15, FR-18 | Workspace Guru (`/teacher`) terjaga kapabilitas DB `teacher`; buat kelas + keanggotaan pemilik atomik; kode undangan acak 8+ karakter ter-hash + rotasi/cabut + gabung `/learn/classes` ber-rate-limit; peninjau & editor draft belah layar (`/teacher/adventures/[id]/review`) dengan `expectedRevision` + konfirmasi tinjauan eksplisit + pembekuan publikasi permanen; konteks kelas siswa terisolasi dari latihan pribadi; dashboard kelas guru (`/teacher/classes/[id]`) dengan denominator nyata terdaftar/mulai/selesai/topik; cabut anggota, arsip publikasi, lapor soal (`POST /api/issues`), hapus petualangan/materi pribadi (`DELETE /api/adventures/:id`). | `T15`–`T21`, `T25`, `T28`, matriks keamanan IDOR lintas kelas & anggota dicabut. |
| **Slice 5: Poles, Aksesibilitas, QA & Bukti Demo** | G4 | Semua P0 | Poles visual `360/390/768/1024/1440px`, verifikasi keyboard & screen reader (live region, fokus, Menjodohkan tanpa drag), audit kontras WCAG AA, audit state loading/error/offline/kosong, regresi penuh (UjianKu klasik + EduHub), pengukuran smoke test Gemini live (latensi & token), panduan demo sintetis (`13_ROADMAP_COMPETITION.md`), pembaruan `docs/IMPLEMENTATION_PROGRESS.md` dan `docs/15_DECISIONS_OPEN_QUESTIONS.md`. | Checklist penuh `T01`–`T28`, tinjauan screenshot, audit kebocoran secret/kunci. |

### Penambahan Dependensi (Minimal & Beralasan)
- **`zod` (dependensi produksi):** Wajib untuk validasi skema ketat JSON AI dan payload API dengan penolakan field tidak dikenal (`07_AI_ADAPTIVE_ENGINE.md`, `10_API_CONTRACTS.md`).
- **Opsional `tsx` atau `vitest` / `@playwright/test` (devDependencies):** Runner bawaan Node 24 `node --test` sudah menjalankan tes `.ts` langsung (`tests/select.test.ts`), jadi unit/integrasi tidak wajib menambah Vitest kecuali resolusi alias `@/*` menghambat. Playwright disarankan di Slice 5 untuk verifikasi viewport/keyboard/E2E otomatis bila owner setuju.
- **Tanpa Redis, tanpa layanan backend terpisah, tanpa game engine, tanpa vector DB.**

### Estimasi Porsi Relatif
Selaras dengan `13_ROADMAP_COMPETITION.md`:
- Slice 0 + Slice 1 (Persiapan, baseline keamanan, skema, token, dunia demo): ~15%
- Slice 2 (Job persisten, pipeline petualangan AI, pratinjau/aktivasi, peta): ~25%
- Slice 3 (Player mini-game, bukti, pemulihan, XP/streak, adapter Tantangan Akhir): ~25%
- Slice 4 (Teacher Studio, kelas, kode undangan, tinjau/terbit, progres kelas): ~15%
- Slice 5 (Poles, aksesibilitas, matriks keamanan, QA regresi, demo): ~20%

---

## 10. Keputusan & Hambatan yang Membutuhkan Persetujuan Owner (Hammad)

Sesuai `AGENTS.md` dan `docs/15_DECISIONS_OPEN_QUESTIONS.md`, mohon konfirmasi hal berikut sebelum memulai perubahan kode atau deploy:

| Prioritas | Item / Ref | Masalah | Opsi / Rekomendasi |
|---|---|---|---|
| **HAMBATAN 1** | Tata Letak Workspace & Repo | `D:\Projects\eduhub` baru berisi dokumen; kode UjianKu asli ada di `D:\Projects\UjianKu` (dengan 13 file lokal `scripts/*`). | **(Rekomendasi A)** Salin codebase UjianKu ke repo `D:\Projects\eduhub` (tanpa `.env.local` dan file materi lokal) agar `D:\Projects\UjianKu` tetap utuh sebagai cadangan dan tim langsung memakai repo `hmad28/eduhub`, ATAU **(B)** Bekerja di branch baru `feat/eduhub-mvp` di dalam `D:\Projects\UjianKu`. |
| **KEPUTUSAN 2** | Patch CVE Kritis | `npm audit` menemukan 5 CVE kritis (`next`, `next-auth`, `@auth/core`, `@auth/drizzle-adapter`, `cross-spawn`) dan 12 tinggi (`drizzle-orm`, dll.). | **(Direkomendasikan)** Terapkan patch keamanan terarah pada Slice 0 lalu verifikasi ulang tes dan build sebelum membangun fitur baru. |
| **KEPUTUSAN 3** | Kelayakan Kompetisi (`Q01`) | Aturan IDN Fest mengenai penggunaan ulang proyek sebelumnya, deklarasi AI, kategori, tema, dan jadwal belum dikonfirmasi. | Owner mengonfirmasi ke panitia IDN Fest. Pengembangan lokal dapat berjalan privat (Gate G0), namun jangan mendaftar/mengumpulkan sebelum dikonfirmasi. |
| **KEPUTUSAN 4** | Hosting & Eksekusi Job (`Q04`) | Paket hosting (Vercel Hobby vs Pro vs self-hosted) menentukan batas `maxDuration` dan dukungan cron/worker untuk job generate persisten. | **(Direkomendasikan untuk P0)** Implementasikan tabel Postgres `generation_jobs` + `POST /api/internal/jobs/run` ber-secret + bounded stage-stepping runner (nol biaya antrean eksternal); konfirmasi paket hosting sebelum deploy staging. |
| **KEPUTUSAN 5** | Kebijakan API Key Gemini & Kuota (`Q11`) | `lib/gemini.ts` saat ini merotasi `GEMINI_API_KEY_1..3`; spesifikasi melarang rotasi bebas untuk mengakali kuota. | **(Direkomendasikan)** Gunakan kunci utama tunggal (`GEMINI_API_KEY_1`, fallback hanya jika diizinkan ketentuan penyedia) + kuota ketat DB (`EDUHUB_GEN_MAX_PER_USER_DAY`, `EDUHUB_GEN_MAX_GLOBAL_DAY`). |
| **KEPUTUSAN 6** | Pemberian Hak Guru (`Q05`) | Cara pengguna memperoleh kapabilitas guru di P0. | **(Direkomendasikan)** Guru demo ter-seed + pemberian eksplisit lewat server/CLI (`user_capabilities`), plus opsi undangan/toggle hanya bila owner menyetujui mode guru mandiri untuk pengujian juri. |
| **KEPUTUSAN 7** | Aset Merek, Arsip & Retensi (`Q06`, `Q09`, `Q10`, `Q13`) | Identitas visual jalur belajar universal bergaya Duolingo, durasi retensi (30 hari job gagal, 30–90 hari log), kebijakan arsip saat sesi berjalan, dan tanpa penyimpanan file mentah. | **(Ditetapkan 2026-12-14)** Jalur belajar universal untuk semua mapel SD/SMP/SMA + karakter pendamping original sederhana di `D1`, nol penyimpanan file mentah, arsip menolak sesi baru sambil mengizinkan anggota sah yang sedang bermain menyelesaikannya, anggota dicabut langsung diblokir. |

---

## 11. Langkah Terotorisasi Berikutnya

Setelah owner mengonfirmasi **Hambatan 1 (tata letak repo)** dan **Keputusan 2–7** (atau menyetujui rekomendasi default), tim dapat langsung memulai **Slice 0 (Persiapan Repo & Baseline Keamanan)** dan membuat `docs/IMPLEMENTATION_PROGRESS.md` untuk melacak setiap ID kebutuhan, pemilik tugas, file berubah, migrasi, serta hasil tes terverifikasi.
