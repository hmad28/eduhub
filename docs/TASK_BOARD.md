# Papan Tugas & Gerbang Persetujuan Hammad (EduHub Task Board)

Dokumen ini adalah **satu-satunya acuan tugas aktif** untuk **Hammad**, **Ziyad**, dan **Dzaki**. Setiap orang cukup fokus pada **1 tugas yang sedang terbuka**, tidak perlu pusing membaca seluruh backlog sekaligus.

> **Pengumuman Hammad, 24 Desember 2026: redesign selesai dan dikunci.**
> - Tampilan EduHub sekarang final. Acuannya [DESAIN_TERKUNCI.md](DESAIN_TERKUNCI.md).
> - Aplikasi sekarang dua bahasa. Teks baru wajib lewat `t()` atau `msg()` dan punya terjemahan di `lib/i18n/en.ts`, kalau tidak `npm test` gagal. Caranya di bagian *Dua bahasa* pada dokumen yang sama.
> - Tombol, tautan, dan kartu baru wajib memakai kelas animasi sorot yang sudah ada.
> - Isi `Z3`–`Z5` dan `D3`–`D5` sudah dikerjakan bareng redesign. Jangan dikerjakan ulang.
> - **Ziyad lanjut ke `Z6`, Dzaki lanjut ke `D6`.** Isi kedua tugas itu sudah diganti, jadi baca lagi dari awal.
> - Tarik `main` terbaru dan buat branch baru. Kalau `components/eduhub/ClassChat.tsx` belum ada, kodenya belum versi redesign.

---

## Aturan Main (Wajib Dibaca Tim & AI Agent)

1. **Kerjakan 1 tugas secara berurutan.** Mulai dari tugas yang berstatus `🟡 SIAP DIKERJAKAN`.
2. **Wajib cek & ACC Hammad sebelum lanjut.** Setelah 1 tugas selesai, kirim PR + bukti setor ke Hammad, lalu **berhenti**.
3. **Dilarang melompat ke tugas `🔒 TERKUNCI`.** Tugas berikutnya baru boleh dikerjakan setelah **Hammad** meninjau hasil tugas sebelumnya, mengubah statusnya menjadi `✅ DISETUJUI HAMMAD`, dan membuka kunci tugas berikutnya di file ini.
4. **Hanya Hammad yang boleh mengubah status menjadi `✅ DISETUJUI HAMMAD` atau membuka kunci tugas berikutnya.**
5. **Wajib patuhi batas file dan anti-slop** sesuai [AGENTS.md](../AGENTS.md) dan [TEAM_WORKFLOW.md](TEAM_WORKFLOW.md).

```mermaid
flowchart TD
  Start["Hammad selesaikan H0 (Fondasi Awal di main)"] --> Unlock1["Hammad buka kunci Z1 dan D1"]
  Unlock1 --> Work["Ziyad kerjakan Z1 & Dzaki kerjakan D1 (paralel)"]
  Work --> Submit["Kirim PR + Bukti Setor -> Status: MENUNGGU CEK HAMMAD"]
  Submit --> Review{"Hammad Cek (Fitur, Batas File, Anti-Slop, Build)"}
  Review -->|Ada catatan| Fix["Status: REVISI -> Perbaiki tugas yang sama"]
  Fix --> Submit
  Review -->|Lolos| Approve["Status: DISETUJUI HAMMAD -> Merge ke main"]
  Approve --> Next["Hammad buka kunci tugas berikutnya (H1 -> Z2 & D2 -> dst.)"]
```

### Arti Status
- `🟡 SIAP DIKERJAKAN` — Tugas sedang terbuka dan boleh langsung dikerjakan.
- `🔵 SEDANG DIKERJAKAN` — Sedang dikerjakan oleh pemilik tugas.
- `🟠 MENUNGGU CEK HAMMAD` — PR sudah dikirim; pemilik tugas berhenti sambil menunggu review Hammad.
- `🔴 REVISI` — Ada perbaikan dari Hammad; selesaikan revisi lalu setor ulang.
- `✅ DISETUJUI HAMMAD` — Sudah dicek, lulus anti-slop & build, dan sudah merge ke `main`.
- `🔁 DIGANTI REDESIGN` — Isinya sudah dikerjakan bersama redesign. Jangan dikerjakan lagi; Hammad mengeceknya di `H3`. Status ini tidak menghalangi tugas berikutnya.
- `🔒 TERKUNCI` — Belum boleh disentuh sampai prasyaratnya disetujui Hammad.

---

## Papan Status Global (Cek Posisi Tim di Sini)

| Tahap | Hammad (Leader) | Ziyad (Fitur / Backend / AI) | Dzaki (Tampilan / UI / UX) |
|---|---|---|---|
| **Tahap 0: Mulai Proyek** | **`H0`** `✅ DISETUJUI HAMMAD` — Clone `rainox28/ujianku`, patch CVE produksi, pasang `zod` & `dbTx`, kontrak tipe awal | *(Siap lanjut `Z1`)* | *(Siap lanjut `D1`)* |
| **Tahap 1: Persiapan Inti** | *(Z1 & D1 ACC — lanjut `H1`)* | **`Z1`** `✅ DISETUJUI HAMMAD` — Perbaiki ekstraksi materi & API materi (PR #1 `4c9b11f`) | **`D1`** `✅ DISETUJUI HAMMAD` — Layout/font, token warna EduHub & aset SVG original (PR #2 `fa183bb`) |
| **Tahap 2: Fondasi & Data Demo** | **`H1`** `✅ DISETUJUI HAMMAD` — Migrasi DB `0006–0009`, `lib/authz`, `proxy.ts`, UploadThing (`Q13`) | **`Z2`** `✅ DISETUJUI HAMMAD` — API preferensi, hadiah XP, seed demo & sinkron UploadThing (PR #4 `2033b26`) | **`D2`** `✅ DISETUJUI HAMMAD` — Landing Page EduHub, Shell `/learn`, `/settings` & komponen dasar (PR #3 `638f862`) |
| **Tahap 3–5: Petualangan, Main, Kelas & Guru** | **`H2`** `✅ DISETUJUI HAMMAD`; `H4` digabung ke `H3` | **`Z3`**, **`Z4`**, **`Z5`** `🔁 DIGANTI REDESIGN` | **`D3`**, **`D4`**, **`D5`** `🔁 DIGANTI REDESIGN` |
| **Tahap 6: Cek Hasil Redesign** | **`H3`** `✅ DISETUJUI HAMMAD` — Redesign + i18n + ujian + loading/scroll + tampilan HP di `main`, migrasi `0010`–`0012` aktif, Gemini `3.5-flash-lite` & login Google live, superadmin `hello@hammad.studio` aktif, audit keamanan lulus | **`Z6`** `✅ DISETUJUI HAMMAD` — Tes otomatis backend redesign + integrasi DB uji PGlite (PR #9 `c4ac830`) | **`D6`** `✅ DISETUJUI HAMMAD` — Cocokkan aplikasi dengan desain terkunci (PR #7 `385d091`) |
| **Tahap 7: Penguatan** | *(Z7 & D7 ACC — siap cek `Z8` & `D8`)* | **`Z7`** `✅ DISETUJUI HAMMAD` — Uji AI asli 10 materi + EN (`gemini-3.5-flash-lite`, perbaikan `adv-2` + `practiceMatching`) | **`D7`** `✅ DISETUJUI HAMMAD` — Aksesibilitas & gerak (PR #8 `910cb27`) |
| **Tahap 8: Siap Demo** *(sekarang)* | **`H5`** `🟡 SIAP DIKERJAKAN` — Gerbang rilis & latihan demo | **`Z8`** `✅ DISETUJUI HAMMAD` — Masa simpan chat 90 hari, penjadwal & uji beban (PR #13) | **`D8`** `✅ DISETUJUI HAMMAD` — Screenshot & bahan demo (PR #12 `feed8c4`) |

---

## Bagian A — Tugas Hammad (Team Leader / Arsitek)

### Tugas `H0` — Siapkan Fondasi Repo & Kontrak Awal *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` (2026-12-14)
- **Membuka kunci:** `Z1` (Ziyad) dan `D1` (Dzaki) -> **Sudah dibuka!**
- **File yang dikerjakan:** repo root, `package.json`, `next.config.ts`, `eslint.config.mjs`, `public/manifest.json`, `.env.example`, `lib/db/index.ts`, `types/eduhub.ts`, `lib/api-response.ts`, serta perbaikan lint/build legacy di `app/exam/*` dan `components/home/LandingPage.tsx`
- **Langkah kerja konkret:**
  1. Salin codebase `D:\Projects\UjianKu` ke repo `eduhub` (tanpa `.env.local`, tanpa `materi/`, tanpa `downloads/`).
  2. Patch kerentanan kritis/tinggi (`next`, `next-auth`, `@auth/drizzle-adapter`, `drizzle-orm`) dan tambahkan `zod`.
  3. Perbaiki `eslint.config.mjs` (abaikan folder besar/skrip lokal) dan hapus komentar salah di baris 1 `public/manifest.json`.
  4. Tambahkan header keamanan dasar (CSP, `X-Content-Type-Options`, `Referrer-Policy`) di `next.config.ts` dan lengkapi `.env.example`.
  5. Tambahkan klien transaksi interaktif Neon `Pool` (`dbTx` via `drizzle-orm/neon-serverless`) di `lib/db/index.ts` tanpa merusak ekspor `db` lama.
  6. Buat kontrak TypeScript awal di `types/eduhub.ts` (format amplop `{ data }` / `{ error }`, tipe `MaterialSegment`, tipe `AdventureTheme`).
  7. Pastikan `npx tsc --noEmit`, `npm run lint`, `npm test`, dan `npm run build` semuanya **LULUS**, merge ke `main`, lalu ubah status `H0` jadi `✅ DISETUJUI HAMMAD` dan buka kunci `Z1` & `D1`.

### Tugas `H1` — Migrasi Database Aditif, Otorisasi Guru & Proxy Rute *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(2026-12-21 / 2026-12-23 — migrasi `0000`–`0009` terpasang di Neon PG `18.7`, 34 tabel + integrasi UploadThing `Q13`)*
- **Membuka kunci:** `Z2` (Ziyad) dan `D2` (Dzaki) -> **Sudah dibuka!**
- **Langkah kerja konkret:**
  1. Buat migrasi aditif `0006`–`0008` di `lib/db/schema.ts` & `lib/db/migrations/` sesuai `docs/09_DATABASE.md` (nol perubahan destruktif ke tabel UjianKu lama).
  2. Bangun guard server di `lib/authz/` untuk cek `user_capabilities` (guru) dan keanggotaan kelas aktif langsung ke DB.
  3. Perbarui `proxy.ts` agar melindungi `/learn/:path*`, `/teacher/:path*`, `/settings`, `/dashboard/:path*`, dan tambahkan rate limit IP pada login password di `lib/auth.ts`.
  4. Uji migrasi di DB uji kosong + cek UjianKu klasik (`/exam/*`, `/dashboard`) tetap normal.

### Tugas `H2` — Review Keamanan Job Runner & Kuota AI *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(2026-12-23 — kontrak `types/eduhub.ts`, `lib/feature-flags.ts`, `lib/authz/job-runner.ts`, `checkGenerationDailyQuotas`, `tests/h2-security.test.ts`)*
- **Membuka kunci:** `Z3` (Ziyad) dan `D3` (Dzaki) -> **Sudah dibuka!**
- **Langkah kerja konkret:**
  1. Finalisasi kontrak tipe draft petualangan & job status di `types/eduhub.ts` bersama Ziyad & Dzaki.
  2. Pasang helper feature flag (`EDUHUB_GENERATION_ENABLED`, `EDUHUB_TEACHER_MODE_ENABLED`) dan konfigurasi batas kuota di `lib/rate-limit.ts`.
  3. Verifikasi rotasi kredensial produksi (Neon & UploadThing) serta aktifkan `UPLOADTHING_PRIVATE_ACL=true` bila memakai paket UploadThing berbayar.

### Tugas `H3` — Gabungkan Redesign, Siapkan Layanan & Cek Keamanan *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(2026-12-27 — seluruh 6 langkah tuntas)*
- **Kenapa duluan:** Ziyad dan Dzaki baru bisa mulai setelah redesign ada di `main`.
- **Progres langkah kerja:**
  1. [x] Commit redesign di branch `feat/hammad-h3-redesign` tanpa `Claude outputs/` dan `data/kurikulum-1.json`, lalu gabungkan ke `main` (PR #5 `4673c84`, dilanjut update i18n/hover PR #6 `9d28899`, fix auth `500fed9`, privasi/syarat/Gemini `b0e449a`, ujian `02f772c`, loading/scroll `a26cd28`).
  2. [x] Jalankan `npx drizzle-kit migrate` untuk migrasi `0010` sampai `0012` di Neon PG `18.7` (`13` migrasi aktif, `39` tabel `public`).
  3. [x] Login Google (fix `DrizzleAdapter` tabel `users`/`accounts` di `lib/auth.ts`) dan generate petualangan live dengan `gemini-3.5-flash-lite` terverifikasi aktif di Neon (`google_accounts: 1`, `ready_jobs: 1`, `GEMINI_API_KEY_1` terpasang di `.env.local` & Vercel).
  4. [x] Akun `hello@hammad.studio` terdaftar dan kapabilitas `superadmin` aktif lewat `node scripts/superadmin.ts hello@hammad.studio` (terverifikasi di `user_capabilities` Neon, 2026-12-27).
  5. [x] Audit keamanan & kompatibilitas UjianKu klasik lulus (nol kunci jawaban bocor, isolasi kelas/chat/superadmin terkunci, UjianKu klasik utuh) + 4 tambalan keamanan kecil/sedang diterapkan (`retry` cek job aktif & kuota harian, rate limit `activityCheck`, kecualikan semua `user_capabilities` dari papan peringkat, jejak `audit_events` + cek `404` pada resolusi laporan chat superadmin).
  6. [x] Kebijakan bawaan `Z8` ditetapkan di `docs/15_DECISIONS_OPEN_QUESTIONS.md`: masa simpan pesan chat kelas `90 hari` (pesan terlapor ditahan sampai selesai) dan penjadwal `POST /api/internal/jobs/run` lewat cron eksternal `1–5 menit` memakai `x-job-runner-secret` dengan fallback `/advance`.

### Tugas `H4` — Audit Keamanan Isolasi Kelas
- **Status:** digabung ke `H3` langkah 5 dan `Z6`.

### Tugas `H5` — Gerbang Rilis Final, Smoke Live Gemini & Demo IDN Fest
- **Status:** `🟡 SIAP DIKERJAKAN` *(dibuka 2026-12-29 setelah `Z8` dan `D8` selesai — seluruh tugas Ziyad `Z1`–`Z8` & Dzaki `D1`–`D8` tuntas!)*
- **Membuka kunci:** rilis final
- **Langkah kerja konkret:**
  1. Jalankan verifikasi akhir (`tsc`, `lint`, `test`, `build`, `npm audit`) dan 1 smoke test Gemini live beranggaran.
  2. Perbarui `docs/IMPLEMENTATION_PROGRESS.md` & `docs/15_DECISIONS_OPEN_QUESTIONS.md`.
  3. Latih alur demo 3–5 menit memakai akun seed (Guru Rina, Nara, Bima) sesuai `docs/13_ROADMAP_COMPETITION.md`.

---

## Bagian B — Tugas Ziyad (Fitur / Backend / AI / Pengujian)

> **Catatan untuk Ziyad & AI Agent-nya:** Hanya kerjakan 1 tugas yang berstatus `🟡 SIAP DIKERJAKAN`. `Z3`–`Z5` sudah dikerjakan bersama redesign, jadi rinciannya di bawah dipakai sebagai daftar perilaku yang harus dibuktikan di `Z6`. Jangan menyentuh file tampilan Dzaki (`components/eduhub/**`, `public/eduhub/**`, `app/globals.css`) atau file inti Hammad (`lib/db/schema.ts`, `lib/auth.ts`, `package.json`).

### Tugas `Z1` — Perbaiki Ekstraksi Materi & Buat API Materi *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(PR #1 merge `4c9b11f` — 2026-12-17; menunggu `H1` sebelum `Z2` dibuka)*
- **Branch:** `feat/ziyad-z1-materi`
- **Tujuan:** Memperbaiki bug pembacaan DOCX/PPTX, menyimpan nomor halaman/slide untuk sitasi sumber, dan memberi API daftar/hapus materi milik sendiri.
- **File yang dikerjakan:** `lib/exam/material.ts`, `app/api/materials/route.ts`, `app/api/materials/[id]/route.ts`, `tests/material.test.ts`
- **Langkah kerja konkret:**
  1. Perbaiki bug regex XML di `lib/exam/material.ts` (ubah `\s` jadi `\\s` agar tag seperti `<w:t xml:space="preserve">` tidak terbuang).
  2. Tambahkan batas ukuran dekompresi ZIP aktual (jangan hanya percaya header metadata), bersihkan karakter kontrol, dan tangani ekstraksi bersegmen (per halaman PDF / per slide PPTX / paragraf DOCX).
  3. Jangan potong teks >40.000 karakter secara diam-diam: kembalikan informasi `truncated: boolean` dan `totalChars` agar UI bisa memberi tahu pengguna.
  4. Buat `GET /api/materials` (hanya milik user login) dan `DELETE /api/materials/[id]` (cek kepemilikan ketat + validasi UUID).
  5. Tulis unit test di `tests/material.test.ts` (file normal, tag `xml:space="preserve"`, file kosong/rusak, format salah, pemotongan >40rb karakter).
- **Larangan anti-slop:** Jangan pakai `as any`, jangan bocorkan materi user lain, jangan simpan file mentah.
- **Bukti setor ke Hammad:** Output `npm test`, `npx tsc --noEmit`, `npm run lint`, dan `npm run build` semuanya lulus.
- **Checklist ACC Hammad:**
  - [x] Hanya menyentuh file milik Ziyad
  - [x] Bug XML `\s` teruji lewat unit test nyata (plus streaming ZIP anti-OOM, `<w:br/>`/`<w:tab/>`, C1 `\u007F-\u009F`)
  - [x] Validasi UUID, `.strict()`, & kepemilikan `GET`/`DELETE /api/materials` lolos
  - [x] `tsc`, `lint`, `test` (`24/24`), `build` lulus

### Tugas `Z2` — API Profil/Preferensi, Hadiah XP & Seed Contoh Petualangan Demo *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(PR #4 merge `2033b26` — 2026-12-23; `H2` lulus, `Z3` sudah dibuka!)*
- **Branch:** `feat/ziyad-z2-seed-dan-profil`
- **Tujuan:** Menyediakan API preferensi pengguna, endpoint total XP/streak, dan skrip seed petualangan demo agar Dzaki bisa menyambungkan UI ke data nyata.
- **File yang dikerjakan:** `app/api/me/preferences/route.ts`, `app/api/me/rewards/route.ts`, `lib/progression/rewards.ts`, `scripts/seed-eduhub.ts`, `hooks/eduhub/useMe.ts`, `tests/rewards.test.ts`, plus wiring rate limit di `app/api/materials/**`
- **Langkah kerja konkret:**
  1. Buat `GET` & `PATCH /api/me/preferences` (validasi Zod untuk `locale`, zona waktu IANA valid, `reducedMotion`, `soundEnabled`).
  2. Buat `GET /api/me/rewards` yang menghitung total XP dari `xp_ledger` dan streak lokal dari `learning_days` (default `Asia/Jakarta`).
  3. Buat skrip seed idempoten `scripts/seed-eduhub.ts` berisi data sintetis sesuai `docs/14_CONTENT_DEMO.md`: Guru Rina (punya kapabilitas guru), Siswa Nara, Siswa Bima, Outsider, kelas demo, dan 1 contoh petualangan belajar lengkap (4 unit `S1`–`S4`, pelajaran, latihan, soal cadangan, tantangan akhir). Password ambil dari env lokal, jangan hardcode password produksi.
  4. Buat hook klien bertipe `hooks/eduhub/useMe.ts` agar siap dipakai Dzaki.
  5. Sambungkan serah terima dari `H1` + UploadThing (`Q13`) pada `app/api/materials/**`: pasang `limitCaller(request, "materialsRead", userId)` di `GET /api/materials` (sertakan `hasRawFile: Boolean(row.storageKey)`, jangan bocorkan `storageKey`!), serta pasang `limitCaller(request, "materialsWrite", userId)` dan `await deleteStoredFiles([deleted.storageKey])` (dari `@/lib/storage/uploadthing`) di `DELETE /api/materials/[id]`.
  6. Tulis unit test perhitungan streak & deduplikasi kunci XP di `tests/rewards.test.ts`.
- **Bukti setor ke Hammad:** Hasil `npm test`, tes menjalankan seed dua kali (idempoten tanpa duplikat), dan bukti `GET /api/me/rewards` + `PATCH /api/me/preferences`.
- **Checklist ACC Hammad:**
  - [x] Tidak ada email/password asli atau secret di kode (`SEED_DEMO_PASSWORD`, `CLASS_INVITE_SECRET` fail-fast, `bcrypt` cost 12, HMAC-SHA256)
  - [x] Seed aman dijalankan ulang (teruji live 2x di Neon PG `18.7`, jumlah baris identik di 22 tabel, `naraSession1` `optionId: "c"` konsisten)
  - [x] Validasi Zod `.strict()` menolak field asing & timezone palsu
  - [x] `tsc`, `lint`, `test` (`46/46` -> `50/50`), `build` (`16/16`) lulus

### Tugas `Z3` — Pipeline Generate Petualangan AI & Job Persisten
- **Status:** `🔁 DIGANTI REDESIGN` *(24 Desember 2026: sudah ada di kode, jangan dikerjakan ulang. Hammad mengeceknya di `H3`. Nama file di bawah adalah rencana lama; yang berlaku ada di kode.)*
- **Branch:** `feat/ziyad-z3-pipeline-ai`
- **Tujuan:** Membangun mesin utama EduHub: ubah topik/materi menjadi draft petualangan tervalidasi lewat job persisten di DB.
- **File yang dikerjakan:** `lib/jobs/**`, `lib/ai/**`, `lib/adventure/**`, `app/api/adventures/**`, `app/api/generations/**`, `app/api/internal/jobs/run/route.ts`, `hooks/eduhub/useAdventure.ts`, `tests/adventure-pipeline.test.ts`
- **Langkah kerja konkret:**
  1. Bangun state machine `generation_jobs` dengan lease token, idempotensi `requestId`, retry backoff terbatas, pembatalan kooperatif, dan `POST /api/internal/jobs/run` memakai **`requireJobRunnerRequest(request)`** dari `@/lib/authz`, **`getJobRunnerConfig()`** & **`isGenerationEnabled()`** dari `@/lib/feature-flags`, serta **`checkGenerationDailyQuotas(userId)`** dari `@/lib/rate-limit` (nol *fire-and-forget*).
  2. Bangun pipeline Gemini terstruktur (`outline` 3–5 topik DAG → `lessons` → `practiceItems` PG/B-S/Menjodohkan + `challengeItems` + `recoveryItems`) dengan validasi Zod ketat, cek DAG asiklik, cek `sourceRefs`, dan verifikasi kunci jawaban buta.
  3. Buat API sesuai kontrak final di `types/eduhub.ts`: `POST /api/adventures/generate` (`202`), `GET /api/generations/:id`, `POST /api/generations/:id/retry`, `POST /api/generations/:id/cancel`, `GET/PATCH /api/adventures/:id/draft`, `POST /api/adventures/:id/activate`, `GET /api/learning-contexts`, `GET /api/learning-contexts/:id/map`.
  4. Buat adapter Gemini palsu deterministik untuk CI dan tulis tes `T05`–`T08` + `T22` (uji prompt injection & JSON rusak).
- **Bukti setor ke Hammad:** Tes `T05`–`T08` lulus penuh, nol kunci jawaban bocor di endpoint `/map`, dan kontrak hook `useAdventure.ts` siap dipakai Dzaki di `D3`.
- **Checklist ACC Hammad:**
  - [ ] Tidak ada panggilan AI di dalam transaksi DB
  - [ ] JSON rusak / graf siklik / item tidak valid ditolak dan tidak pernah terbit
  - [ ] `GET /map` 100% bebas kunci jawaban
  - [ ] `tsc`, `lint`, `test`, `build` lulus

### Tugas `Z4` — Mesin Main Aktivitas, Pemulihan Adaptif & Tantangan Akhir
- **Status:** `🔁 DIGANTI REDESIGN` *(24 Desember 2026: sudah ada di kode, jangan dikerjakan ulang. Hammad mengeceknya di `H3`. Nama file di bawah adalah rencana lama; yang berlaku ada di kode.)*
- **Branch:** `feat/ziyad-z4-player-dan-adaptasi`
- **Tujuan:** Menyelesaikan seluruh alur main siswa: submit jawaban aman, XP unik, bukti per topik, Misi Pemulihan adaptif, dan Tantangan Akhir terhubung UjianKu.
- **File yang dikerjakan:** `lib/assessment/**`, `lib/progression/evidence.ts`, `lib/progression/recovery.ts`, `app/api/learning-contexts/[id]/sessions/route.ts`, `app/api/learning-contexts/[id]/progress/route.ts`, `app/api/learning-contexts/[id]/recovery/route.ts`, `app/api/activities/[id]/route.ts`, `app/api/activities/[id]/submit/route.ts`, `hooks/eduhub/useActivityPlayer.ts`, `tests/adaptation.test.ts`
- **Langkah kerja konkret:**
  1. Buat `POST /api/learning-contexts/:id/sessions` dan `GET /api/activities/:id` dengan proyeksi DTO publik ketat (kunci & penjelasan dibuang sebelum submit).
  2. Buat `POST /api/activities/:id/submit` di dalam transaksi `dbTx` (kunci baris sesi, idempoten `requestId`, hitung skor PG/Benar-Salah/Menjodohkan di server, simpan `activity_item_results`, `node_progress`, `topic_evidence`, `xp_ledger`, `learning_days`).
  3. Bangun mesin bukti topik & rekomendasi pemulihan deterministik sesuai `docs/07_AI_ADAPTIVE_ENGINE.md` (`>=3 item & <60%` = disarankan tinjau ulang; opsional setelah salah; pilih soal cadangan belum dilihat; fallback pelajaran bila habis).
  4. Buat adapter Tantangan Akhir (`lib/assessment/challenge-adapter.ts`): terima set soal tetap terverifikasi, perbaiki bobot skor jadi **100% PG saat 0 essay** (tanpa merusak ujian klasik), sediakan hidrasi server, dan rekonsiliasi progres sekali jalan.
  5. Tulis tes `T01`–`T03` & `T09`–`T14` (termasuk tes submit ganda bersamaan).
- **Bukti setor ke Hammad:** Semua tes lulus, inspeksi payload sebelum submit membuktikan 0 kunci jawaban, dan UjianKu klasik tetap lulus uji.
- **Checklist ACC Hammad:**
  - [ ] Skor 0-essay Tantangan Akhir bisa mencapai 100 (bukan mentok 70)
  - [ ] Submit bersamaan tidak menggandakan XP atau hasil
  - [ ] Rekomendasi pemulihan kelas hanya mengambil soal cadangan tertinjau
  - [ ] `tsc`, `lint`, `test`, `build` lulus

### Tugas `Z5` — API Kelas, Kode Undangan, Publikasi Guru & Privasi
- **Status:** `🔁 DIGANTI REDESIGN` *(24 Desember 2026: sudah ada di kode, jangan dikerjakan ulang. Hammad mengeceknya di `H3`. Nama file di bawah adalah rencana lama; yang berlaku ada di kode.)*
- **Branch:** `feat/ziyad-z5-classroom-api`
- **Tujuan:** Membangun seluruh backend Teacher Studio dan isolasi data kelas.
- **File yang dikerjakan:** `lib/classroom/**`, `app/api/classes/**`, `app/api/issues/route.ts`, `app/api/adventures/[id]/route.ts`, `hooks/eduhub/useClassroom.ts`, `tests/classroom-authz.test.ts`
- **Langkah kerja konkret:**
  1. Buat `POST/GET /api/classes` (wajib kapabilitas guru, atomik buat keanggotaan pemilik), `POST /api/classes/:id/invites/rotate` (kode acak 8+ karakter disimpan digest ter-hash), dan `POST /api/classes/join` (rate limit ketat, tidak pernah memberi hak guru).
  2. Buat `POST /api/classes/:id/publications` (wajib `expectedRevision` persis + `reviewConfirmed`, membekukan versi dalam transaksi), `POST .../start`, `POST .../archive`, dan `POST .../members/:userId/revoke`.
  3. Buat `GET /api/classes/:id/publications/:pubId/progress` dengan denominator nyata dari daftar siswa aktif (`terdaftar`, `mulai`, `selesai`, ketepatan per topik — siswa belum mulai tidak dihitung nol).
  4. Buat `POST /api/issues` (lapor soal) dan `DELETE /api/adventures/:id` (hapus pribadi / arsip jika sudah terbit kelas).
  5. Tulis tes matriks keamanan `T15`–`T21`, `T25`, `T28` (uji orang luar tukar ID, siswa dicabut langsung ditolak, guru gagal baca latihan pribadi siswa).
- **Bukti setor ke Hammad:** Seluruh tes isolasi keamanan `T15`–`T21` lulus 100%.
- **Checklist ACC Hammad:**
  - [ ] Tidak ada kode undangan mentah di DB atau log
  - [ ] Draft belum ditinjau / revisi usang ditolak (`409`/`422`)
  - [ ] Siswa dicabut langsung mendapat penolakan akses
  - [ ] `tsc`, `lint`, `test`, `build` lulus

### Tugas `Z6` — Tes Otomatis untuk Backend Redesign *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(PR #9 merge `c4ac830` — 2026-12-29 + handoff `@electric-sql/pglite@0.6.4` & rapihan `register.mjs` di `main`)*
- **Branch:** `feat/ziyad-z6-tes-backend`
- **Tujuan:** Backend redesign sudah lolos uji saat dibuat, tapi uji API-nya belum disimpan di repo. Tugas ini membuatnya bisa dijalankan ulang siapa saja.
- **File yang dikerjakan:** `tests/**`, plus perbaikan bug di area Ziyad (`lib/adventure/**`, `lib/assessment/**`, `lib/classroom/**`, `lib/progression/**`, `lib/jobs/**`, `lib/ai/**`, dan rute API-nya)
- **Langkah kerja konkret:**
  1. Baca `docs/10_API_CONTRACTS.md` dan bagian redesign di `docs/IMPLEMENTATION_PROGRESS.md`, lalu coba alur murid dan guru memakai akun dari `scripts/seed-eduhub.ts`.
  2. Buat tes yang berjalan ke **database uji sendiri** (Postgres lokal atau branch Neon). Jangan pakai database bersama.
  3. Tulis tes untuk `T03`, `T08`–`T21`, `T25`, `T27`, dan `T28` di `docs/12_TESTING_RELEASE.md`, pakai AI tiruan di `lib/ai/fake.ts`.
  4. Tambahkan tes fitur baru: peringkat dan setelan tidak ikut, riwayat ujian cuma milik sendiri, dan chat kelas (orang luar ditolak, kontak dan link murid ditolak, dibisukan, chat ditutup, laporan soal guru tidak terlihat guru).
  5. Perbaiki bug yang ketemu di area sendiri. Bug di area lain dicatat sebagai permintaan serah terima.
- **Bukti setor ke Hammad:** satu perintah untuk menjalankan semua tes, jumlah tes lulus, dan daftar bug yang ketemu.
- **Checklist ACC Hammad:**
  - [x] Tes gagal kalau pengecekan aksesnya sengaja dilepas (5 mutasi non-redundan di `sessions.ts`, `draft.ts`, `service.ts`, `policy.ts` terverifikasi gagal)
  - [x] Tidak ada tes yang menyentuh database bersama atau memanggil Gemini (PGlite in-memory + guard `TEST_DATABASE_URL !== DATABASE_URL` + `fetch` guard = `0` panggilan Gemini)
  - [x] Tidak ada perubahan tampilan
  - [x] `tsc`, `lint`, `test` (`101/101`), `build` lulus

### Tugas `Z7` — Uji AI Asli dengan 10 Materi *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(2026-12-29 — prep runner & 10 materi PR #10 `301b775` oleh Ziyad + eksekusi live `gemini-3.5-flash-lite`, audit manual, & perbaikan `adv-2` oleh Hammad; laporan lengkap di [Z7_AI_EVAL_REPORT.md](Z7_AI_EVAL_REPORT.md); membuka kunci `Z8` & `D8`!)*
- **Branch:** `feat/ziyad-z7-uji-ai`
- **Tujuan:** Membuktikan petualangan buatan Gemini benar dan layak dipakai, karena selama ini baru diuji dengan AI tiruan.
- **Langkah kerja konkret:**
  1. [x] Batas biaya ditetapkan (`<=600.000` token; realisasi total `250.121` token).
  2. [x] 10 materi SD–SMA (`M01`–`M10` termasuk kosong, kontradiksi, prompt injection) + 1 materi Inggris (`EN01`) dijalankan live ke `gemini-3.5-flash-lite`.
  3. [x] Audit manual seluruh soal terbit: ketemu bug 0/40 `matching` lolos (`pairs` opsional di `responseSchema`), istilah luar sumber & kontradiksi di `M09`, opsi ganda di `M04 #3`, awalan `True or False:` & referensi out-of-range di `EN01`.
  4. [x] Perbaikan `adv-2` (`practiceMatching` wajib di `responseSchema`, aturan kontradiksi & grounding ketat, fallback `topic.sourceRefs`, `answerMatches` bilingual/fleksibel) dan uji ulang `M02`, `M04`, `M09`, `EN01` (`matching` 6/6 lolos, 0 `sourceRefs` kosong).
  5. [x] Waktu dan token per petualangan dicatat di [Z7_AI_EVAL_REPORT.md](Z7_AI_EVAL_REPORT.md).
- **Bukti setor ke Hammad:** [Z7_AI_EVAL_REPORT.md](Z7_AI_EVAL_REPORT.md) + verifikasi `typecheck`, `lint`, `test`, `build` lulus.

### Tugas `Z8` — Masa Simpan Chat, Penjadwal & Uji Beban *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(PR #13 — 2026-12-29, dikerjakan Dzaki atas pengalihan Ziyad + resolusi `fail()` energi & kait `deleteExpiredGuests()` oleh Hammad; seluruh tugas `Z1`–`Z8` tuntas!)*
- **Branch:** `feat/ziyad-z8-penguatan`
- **Langkah kerja konkret:**
  1. [x] Penghapusan pesan chat kelas `> 90 hari` secara batch & idempoten (`purgeExpiredMessages` di `lib/classroom/chat.ts`), menahan seluruh pesan dengan laporan belum selesai (`resolved_at IS NULL`) termasuk laporan campuran, dan cascade laporan selesai.
  2. [x] Job runner (`POST /api/internal/jobs/run` + `lib/jobs/runner.ts`) teraudit memproses petualangan sampai `ready` tanpa `/advance`, memulihkan lease kedaluwarsa, memperbaiki guard `!locked` & `advanceJobDetailed` (tidak memutus batch saat 1 job backoff), dan menjalankan `purgeExpiredMessages()` + `deleteExpiredGuests()` di luar saklar `EDUHUB_GENERATION_ENABLED`.
  3. [x] Uji beban simulasi lokal PGlite (`tests/z8-chat-load.ts`, 50 kelas × 60 pesan, 5/10/20/50 poller) + proyeksi analitis & usulan backoff polling adaptif `5s -> 15s -> 30s` + penggabungan query `roomState`.
  4. [x] Ajuan konfigurasi cron eksternal (`1–5 menit` ke `/api/internal/jobs/run` memakai `x-job-runner-secret`) & tipe `JobRunnerBatchSummaryDTO` opsional di `types/eduhub.ts` selesai dicatat/diterapkan.
- **Bukti setor ke Hammad:** `tests/z8-hardening.test.ts`, `tests/z8-chat-load.ts`, dan verifikasi `typecheck`, `lint`, `test` (`123/123`), `build` lulus.

---

## Bagian C — Tugas Dzaki (Tampilan / Frontend / UI/UX / Aset Original)

> **Catatan untuk Dzaki & AI Agent-nya:** Hanya kerjakan 1 tugas yang berstatus `🟡 SIAP DIKERJAKAN`. Tampilan sudah dikunci di [DESAIN_TERKUNCI.md](DESAIN_TERKUNCI.md), jadi tugasmu merapikan dan membuktikan, bukan mendesain ulang. Jangan menyentuh rute API Ziyad (`app/api/**`, `lib/ai/**`, `lib/assessment/**`) atau file inti Hammad (`lib/db/**`, `lib/auth.ts`, `package.json`). Selalu sertakan **alasan 1 baris** di PR untuk pilihan warna, layout, dan animasi utama (`anti-slop`).

### Tugas `D1` — Perbaiki Fondasi Layout, Token Desain EduHub & Aset SVG Original *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(PR #2 merge `fa183bb` — 2026-12-21; menunggu `H1` sebelum `D2` dibuka)*
- **Branch:** `feat/dzaki-d1-design-system`
- **Tujuan:** Menyiapkan identitas visual original EduHub yang ceria, bernuansa petualangan/fantasi ringan bergaya jalur belajar Duolingo, dan bersifat umum untuk semua mapel SD/SMP/SMA sesuai UjianKu (tidak menjerumus ke tema cyber/IT) tanpa merusak tampilan UjianKu klasik.
- **File yang dikerjakan:** `app/layout.tsx`, `app/globals.css`, `public/eduhub/**`, `components/eduhub/EduMascot.tsx`, `components/eduhub/AdventureButton.tsx`, `components/eduhub/StateCards.tsx`
- **Langkah kerja konkret:**
  1. Perbaiki `app/layout.tsx`: hapus `maximumScale: 1` dan `userScalable: false` agar pinch-zoom berfungsi (WCAG 1.4.4), dan rapikan pemuatan font (`Plus Jakarta Sans` & `Inter`) agar tidak memblokir render.
  2. Tambahkan token warna semantik EduHub (`docs/05_DESIGN_SYSTEM.md`, termasuk aksen unit `indigo`, `emerald`, `amber`, `sky`, `rose`) dan aturan `@media (prefers-reduced-motion: reduce)` di `app/globals.css` tanpa menghapus kelas CSS lama yang masih dipakai `/exam/*` & `/dashboard`.
  3. Buat aset SVG original statis di `public/eduhub/`: karakter pendamping belajar original yang simpel & ramah pelajar Indonesia (5 ekspresi: `idle`, `thinking`, `encourage`, `celebrate`, `resting`) dan elemen jalur belajar bersih (dilarang menjiplak maskot/aset Duolingo).
  4. Buat 3 komponen inti pertama di `components/eduhub/`: `EduMascot.tsx`, `AdventureButton.tsx` (taktil, target sentuh `>=44px`, fokus keyboard jelas), dan `StateCards.tsx` (template kartu Loading, Kosong, Error + tombol Coba Lagi).
- **Larangan anti-slop:** Jangan pakai gradasi ungu-pink neon generik, jangan buat tombol mati, cek kontras minimal 4.5:1.
- **Bukti setor ke Hammad:** Screenshot komponen di layar `360px` dan `1440px`, alasan desain 1 baris, dan hasil `npx tsc --noEmit` + `npm run lint` + `npm run build` lulus.
- **Checklist ACC Hammad:**
  - [x] Hanya menyentuh file milik Dzaki (15 file: `app/layout.tsx`, `app/globals.css`, `components/eduhub/**`, `public/eduhub/**`)
  - [x] Halaman UjianKu lama (`/exam/setup`, `/dashboard`) aman (kelas CSS lama utuh & build lulus; cek visual dev server disarankan saat `D2`)
  - [x] Maskot & aset 100% SVG original ringan (Rubah Penjelajah non-robot + 5 ikon/pita jalur)
  - [x] Kontras WCAG AA, zoom mobile, & `prefers-reduced-motion` lulus hingga CSS produksi (`.next/static/chunks/0s7-1es0370i9.css`)

### Tugas `D2` — Landing Page EduHub, Shell Belajar `/learn` & Halaman `/settings` *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(PR #3 merge `638f862` — 2026-12-23; menunggu `Z2` & `H2` sebelum `D3` dibuka)*
- **Branch:** `feat/dzaki-d2-landing-dan-learn-home`
- **Tujuan:** Membangun wajah utama EduHub yang jujur, ceria, dan langsung terhubung ke data nyata (memakai hook `useMe` dari `Z2`).
- **File yang dikerjakan:** `app/page.tsx`, `app/learn/layout.tsx`, `app/learn/page.tsx`, `app/settings/page.tsx`, `components/eduhub/AppShell.tsx`, `components/eduhub/WorldCard.tsx`, `components/eduhub/RewardPill.tsx`, `components/eduhub/ProgressBar.tsx`
- **Langkah kerja konkret:**
  1. Bangun Landing Page baru di `app/page.tsx` dengan identitas EduHub (hero + pratinjau jalur belajar universal ala Duolingo + karakter pendamping original + penjelasan alur singkat + CTA mulai belajar + pintu masuk guru + tautan jelas ke UjianKu klasik). **Hapus klaim palsu `"< 5s Generate AI"` dan deskripsi terpotong `"..."`.**
  2. Bangun `AppShell.tsx` responsif (sidebar ringkas di desktop, bottom nav 4 menu di mobile: Petualangan, Pustaka, Kelas, Profil — tidak merender keduanya sekaligus di urutan Tab).
  3. Bangun `/learn` (kartu Lanjutkan Petualangan, XP & streak ringkas, daftar dunia pribadi/kelas, tombol cepat latihan klasik, dan state kosong pelajar baru).
  4. Bangun `/settings` (toggle pengurangan gerak & suara, zona waktu, pemberitahuan privasi & AI yang jujur termasuk peringatan jangan mengunggah dokumen pribadi sensitif, daftar materi pribadi + tombol hapus, dan opsional unggah avatar memakai `useUploadThing("avatarUploader")` dari `@/lib/storage/client`).
  5. Perbarui `metadata.title`/`description` di `app/layout.tsx` ke identitas EduHub, dan koordinasikan redirect pasca-login default ke `/learn` bersama Hammad (`proxy.ts`). Catatan paralel: konsumsi kontrak `types/eduhub.ts` (`/api/me/preferences`, `/api/me/rewards`, `/api/materials`) tanpa menyentuh file backend Ziyad.
- **Larangan anti-slop:** Nol testimoni palsu, nol angka statistik rekayasa, nol buzzword ("Revolusioner/Seamless/Next-Gen"), nol link navbar menuju halaman yang belum ada.
- **Bukti setor ke Hammad:** Klik-uji seluruh tautan & toggle di `360px` dan `1440px` tanpa console error + build lulus.
- **Checklist ACC Hammad:**
  - [x] Semua tombol & link benar-benar mengarah ke tujuan valid (`/`, `/login`, `/register`, `/learn`, `/settings`, `/exam/setup`, `/dashboard`)
  - [x] State Loading, Kosong, Error ada di `/learn` dan `/settings` (termasuk cabang error `fetchUserPreferences()` & fokus modal dialog hapus)
  - [x] Struktur responsif anti-overflow `360px` (`overflow-x-clip`, `pb-28`, satu navigasi aktif per breakpoint; audit visual penuh lanjut `D6`)
  - [x] `tsc`, `lint`, `test` (`35/35`), `build` (`16/16`) lulus

### Tugas `D3` — UI Buat Petualangan, Status Generate, Pratinjau Draft & Peta Dunia
- **Status:** `🔁 DIGANTI REDESIGN` *(24 Desember 2026: sudah ada di kode, jangan dikerjakan ulang. Hammad mengeceknya di `H3`. Nama file di bawah adalah rencana lama; yang berlaku ada di kode.)*
- **Branch:** `feat/dzaki-d3-buat-dan-peta-dunia`
- **Tujuan:** Menyambungkan UI kreasi petualangan dan Peta Dunia interaktif ke kontrak final `types/eduhub.ts` (sehingga paralel dengan `Z3`, lalu otomatis tersambung ke API & hook Ziyad).
- **File yang dikerjakan:** `app/learn/new/page.tsx`, `app/learn/generations/[id]/page.tsx`, `app/learn/adventures/[id]/page.tsx`, `components/eduhub/GenerationStatus.tsx`, `components/eduhub/JourneyMap.tsx`, `components/eduhub/JourneyNode.tsx` (serta link/integrasi kartu dunia di `components/eduhub/LearnHomeClient.tsx`)
- **Langkah kerja konkret:**
  1. Bangun `/learn/new`: pilih sumber (topik atau unggah PDF/DOCX/PPTX <=10MB atau pilih materi lama), pilih jenjang/bahasa, tampilkan info jujur jika teks terpotong >40rb karakter, dan cegah klik ganda.
  2. Bangun `/learn/generations/[id]`: karakter pendamping + tahapan status nyata dari polling server (`queued` → `running` → `validating` → `ready`/`failed`), tombol Batal & Coba Lagi, bisa ditinggal lalu dibuka lagi.
  3. Bangun tampilan Pratinjau Draft (label konten AI, kartu 3–5 topik, referensi segmen sumber, tombol Aktifkan Petualangan).
  4. Bangun Peta Dunia Interaktif di `/learn/adventures/[id]`: jalur SVG dekoratif + tombol `<button>` HTML asli untuk tiap node (`LESSON`, `PRACTICE`, `CHALLENGE`, side mission `RECOVERY`) + tombol pindah ke **Tampilan Daftar Aksesibel** untuk keyboard/screen reader + CTA bawah stabil di mobile.
- **Bukti setor ke Hammad:** Demo dari upload/topik → status job → pratinjau → peta dunia di mobile `360px` dan desktop `1440px`, termasuk uji keyboard `Tab`/`Enter`.
- **Checklist ACC Hammad:**
  - [ ] Tidak memakai progress bar palsu berbasis `setInterval`
  - [ ] Peta bisa dioperasikan penuh dengan keyboard & punya alternatif daftar
  - [ ] Status gagal generate & error jaringan tampil rapi dengan tombol coba lagi
  - [ ] `tsc`, `lint`, `build` lulus

### Tugas `D4` — UI Player Aktivitas Fokus, Menjodohkan Aksesibel & Layar Hasil
- **Status:** `🔁 DIGANTI REDESIGN` *(24 Desember 2026: sudah ada di kode, jangan dikerjakan ulang. Hammad mengeceknya di `H3`. Nama file di bawah adalah rencana lama; yang berlaku ada di kode.)*
- **Branch:** `feat/dzaki-d4-player-dan-hasil`
- **Tujuan:** Menciptakan pengalaman bermain belajar yang seru, taktil, responsif, dan terhubung ke API `Z4`.
- **File yang dikerjakan:** `app/learn/adventures/[id]/play/[nodeId]/page.tsx`, `app/learn/adventures/[id]/results/page.tsx`, `components/eduhub/PlayerShell.tsx`, `components/eduhub/AnswerOption.tsx`, `components/eduhub/MatchingBoard.tsx`, `components/eduhub/FeedbackPanel.tsx`, `components/eduhub/CompletionPanel.tsx`
- **Langkah kerja konkret:**
  1. Bangun `PlayerShell.tsx` mode fokus (tanpa sidebar/bottom nav pengganggu, progress bar atas, footer Periksa/Lanjut lengket dengan safe-area padding).
  2. Bangun tampilan untuk 4 mode: Pelajaran Mikro (blok paragraf/contoh/callout + tombol Selesai Baca), Pilihan Ganda, Benar/Salah, dan `MatchingBoard.tsx` (**klik-untuk-memasangkan + navigasi keyboard + batal pasangan**, bukan drag-only).
  3. Bangun `FeedbackPanel.tsx` (`aria-live="polite"`, ikon + teks ramah *"Hampir! Yuk, lihat kenapa."*, penjelasan, referensi sumber) dan `CompletionPanel.tsx` (XP nyata dari server + selebrasi singkat yang mati otomatis saat *reduced motion*).
  4. Bangun cangkang bertema Tantangan Akhir (timer server, navigasi nomor, konfirmasi kumpulkan) dan `/learn/adventures/[id]/results` (ringkasan observasi per topik lengkap dengan label jujur *"Bukti awal"*, serta kartu tawaran **Misi Pemulihan** beserta alasannya).
- **Bukti setor ke Hammad:** Uji main semua jenis aktivitas (termasuk Menjodohkan hanya pakai keyboard), uji jawaban salah → muncul Misi Pemulihan, dan cek tidak ada XP optimistis sebelum respons server.
- **Checklist ACC Hammad:**
  - [ ] Menjodohkan jalan 100% lewat tap dan keyboard tanpa drag
  - [ ] Benar/salah dibedakan dengan ikon + teks (bukan warna saja)
  - [ ] Selebrasi mematuhi `prefers-reduced-motion` dan pengaturan user
  - [ ] `tsc`, `lint`, `build` lulus

### Tugas `D5` — Teacher Studio Tenang, Gabung Kelas & Dashboard Progres Kelas
- **Status:** `🔁 DIGANTI REDESIGN` *(24 Desember 2026: sudah ada di kode, jangan dikerjakan ulang. Hammad mengeceknya di `H3`. Nama file di bawah adalah rencana lama; yang berlaku ada di kode.)*
- **Branch:** `feat/dzaki-d5-teacher-studio`
- **Tujuan:** Membangun pengalaman guru yang tenang dan efisien (ENERGY 1, tanpa gamifikasi guru) serta halaman gabung kelas untuk siswa, terhubung ke API `Z5`.
- **File yang dikerjakan:** `app/learn/classes/page.tsx`, `app/teacher/layout.tsx`, `app/teacher/page.tsx`, `app/teacher/adventures/[id]/review/page.tsx`, `app/teacher/classes/[id]/page.tsx`, `components/eduhub/DraftEditor.tsx`, `components/eduhub/TeacherClassCard.tsx`
- **Langkah kerja konkret:**
  1. Bangun `/learn/classes`: form masukkan kode gabung kelas (validasi error ramah), daftar kartu kelas diikuti, dan tombol buka petualangan kelas.
  2. Bangun shell `/teacher` yang tenang & netral (navigasi: Beranda, Petualangan, Kelas — tanpa XP guru) beserta daftar kelas dan draft menunggu tinjauan.
  3. Bangun `/teacher/adventures/[id]/review`: layar belah 2 kolom di desktop (sumber/topik di kiri, pratinjau/editor item di kanan) & tab di mobile; edit pertanyaan/opsi/penjelasan, tombol konfirmasi *"Saya sudah meninjau seluruh aktivitas pada revisi ini"*, dan dialog Terbitkan ke kelas.
  4. Bangun `/teacher/classes/[id]`: kelola & rotasi kode undangan, daftar publikasi (termasuk tombol Arsip), tabel progres siswa & agregasi per topik yang menampilkan denominator nyata (`terdaftar`, `mulai`, `selesai`, `benar/terjawab`) dan tombol cabut anggota dengan konfirmasi.
- **Bukti setor ke Hammad:** Alur lengkap buat kelas → salin kode → siswa gabung → guru tinjau & terbit → dashboard menampilkan denominator nyata (termasuk state kelas kosong & siswa belum mulai).
- **Checklist ACC Hammad:**
  - [ ] Teacher Studio tenang & bebas gamifikasi palsu
  - [ ] Tombol Terbitkan terkunci sebelum centang tinjauan & validasi lulus
  - [ ] Layar belah rapi di desktop `1440px` dan tidak pecah di mobile `360px`
  - [ ] `tsc`, `lint`, `build` lulus

### Tugas `D6` — Cocokkan Aplikasi dengan Desain Terkunci *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(PR #7 merge `385d091` — 2026-12-24; membuka kunci `D7`!)*
- **Branch:** `feat/dzaki-d6-cocokkan-desain`
- **Tujuan:** Memastikan semua layar di aplikasi sama dengan desain yang dikunci dan rapi di semua ukuran.
- **File yang dikerjakan:** `components/eduhub/**`, `components/home/**`, `components/auth/**`, `app/globals.css`, `public/eduhub/**`, dan tampilan di `app/(app)/learn/**`, `app/teacher/**`, `app/(app)/settings/**`
- **Langkah kerja konkret:**
  1. Baca [DESAIN_TERKUNCI.md](DESAIN_TERKUNCI.md) sampai habis, termasuk tabel *Beda yang disengaja*.
  2. Buka tiap alamat di tabel layar pada `360`, `390`, `768`, `1024`, dan `1440px`, lalu bandingkan dengan gambarnya.
  3. Cek juga keadaan yang jarang kelihatan: kosong, lagi dimuat, gagal, nama panjang, kelas dengan 40 murid, dan soal yang panjang.
  4. Klik semua tombol, tab, dan dialog di tiap layar.
  5. Perbaiki yang beda atau pecah. Kalau ada bagian yang menurutmu perlu diubah desainnya, tulis usulannya dan tunggu jawaban Hammad.
- **Larangan:** jangan mengganti warna, font, tata letak, ikon, atau ilustrasi, dan jangan membuat ulang komponen yang sudah ada.
- **Bukti setor ke Hammad:** tabel per layar (ukuran yang dicek, temuan, perbaikan) dan screenshot sebelum serta sesudah untuk yang diubah.
- **Checklist ACC Hammad:**
  - [x] Semua layar di tabel desain sudah dicek (rute publik diuji live `25/25` anti-overflow + `10` screenshot; rute login diaudit kode & dilanjutkan cek visual Preview saat `D7`)
  - [x] Tidak ada scroll ke samping atau teks kepotong di `360px`
  - [x] Tidak ada perubahan desain tanpa izin (11 file milik Dzaki + serah terima 2 kunci `lib/i18n/en.ts` diselesaikan Hammad)
  - [x] `tsc`, `lint`, `test` (`73/73`), `build` (`28/28`) lulus

### Tugas `D7` — Aksesibilitas & Gerak *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(PR #8 merge `910cb27` — 2026-12-24; `D8` tetap `🔒 TERKUNCI` menunggu `Z7` disetujui)*
- **Branch:** `feat/dzaki-d7-aksesibilitas`
- **Langkah kerja konkret:**
  1. Selesaikan alur murid dan guru cuma pakai keyboard, termasuk Menjodohkan, dialog, dan chat (`T23`).
  2. Coba dengan pembaca layar di peta, latihan, dan chat. Pastikan benar, salah, dan pesan baru terbaca.
  3. Cek kontras WCAG AA dan target sentuh minimal `44px`.
  4. Pastikan semua gerak berhenti lewat setelan sistem maupun setelan Kurangi animasi (termasuk catatan `.eh-btn:active` di `app/globals.css`), dan animasinya tetap mulus di HP biasa.
  5. Perbaiki tanpa mengubah desain (sekalian cek visual layar ber-login lewat Vercel Preview / staging).
- **Bukti setor ke Hammad:** daftar alur yang dicoba, temuan, dan perbaikannya.
- **Checklist ACC Hammad:**
  - [x] Keyboard + `Escape` + kembali fokus pada `MatchingBoard`, `JourneyMapClient`, `LandingHeader`, dan live region `"Pesan baru"` di `ClassChat`
  - [x] Target sentuh `>=44px` (`min-width: 44px` di `.eh-seg > button`, terverifikasi `10/10` live headless Chrome)
  - [x] Reduced-motion penuh (`@media` & `[data-reduced-motion="true"]`) terverifikasi hingga CSS produksi (termasuk blok LightningCSS)
  - [x] Kontras `.eh-disc-done` diputuskan Hammad (Pilihan A: ikon `#24243A` di atas `#3CCB82`)
  - [x] `tsc`, `lint`, `test` (`73/73`), `build` (`28/28`) lulus

### Tugas `D8` — Screenshot & Bahan Demo *(Selesai)*
- **Status:** `✅ DISETUJUI HAMMAD` *(PR #12 merge `feed8c4` — 2026-12-29; seluruh tugas Dzaki `D1`–`D8` tuntas!)*
- **Branch:** `feat/dzaki-d8-bahan-demo`
- **Langkah kerja konkret:**
  1. [x] Akun demo sintetis (`scripts/seed-eduhub.ts`) aktif di `https://eduhub.hammad.studio` tanpa data orang asli.
  2. [x] 24 screenshot asli (`12` layar × laptop `1440×900` & HP `390×844` tampilan terbaru) tersimpan di `docs/demo/*.webp` (`1,23 MB`).
  3. [x] `README.md` diperbarui dengan tabel *Preview Tampilan & Alur Demo* serta panduan alur demo 7 langkah (`24/24` tautan valid, `0` kebocoran password/data pribadi).
- **Bukti setor ke Hammad:** `docs/demo/*.webp` (`24` file) + `README.md` terverifikasi `typecheck`, `lint`, `test` (`112/112`), `build`.

---

## Template Laporan Setor Tugas (Copy-Paste saat Lapor ke Hammad)

```markdown
### Laporan Selesai Tugas: [Kode Tugas, mis. Z1 / D1]
- **Dikerjakan oleh:** [Ziyad / Dzaki]
- **Branch / PR:** `feat/...`
- **File yang diubah:**
  - `path/file-1`
  - `path/file-2`
- **Yang sudah dikerjakan:**
  - ...
- **Alasan keputusan desain 1 baris (khusus Dzaki):**
  - Warna/layout/animasi: ...
- **Bukti verifikasi nyata:**
  - `npx tsc --noEmit`: LULUS
  - `npm run lint`: LULUS
  - `npm test`: LULUS (... tes)
  - `npm run build`: LULUS
- **Permintaan serah terima lintas file (jika ada):** Tidak ada / butuh Hammad atau rekan mengubah ...
- **Status:** Mengubah status ke `🟠 MENUNGGU CEK HAMMAD` — berhenti sampai ada ACC.
```
