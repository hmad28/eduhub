# EduHub — Catatan Progres Implementasi

Dokumen ini mencatat seluruh pekerjaan terverifikasi per tugas pada [docs/TASK_BOARD.md](TASK_BOARD.md), termasuk file berubah, perintah verifikasi nyata, dan keterbatasan yang diketahui.

---

## Tugas `H0` — Fondasi Repo, Baseline Keamanan & Kontrak Awal (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-14
- **Pemilik:** Hammad (Leader)
- **Basis kode yang digabung:** `https://github.com/rainox28/ujianku.git` (commit `0f400b4` — *"Pick unseen questions per student and add bank quality controls"*)
- **Kebutuhan / Gate terkait:** Gate `G0` (Persiapan Repo & Baseline Keamanan), prasyarat `Z1` dan `D1`

### Perubahan yang Diterapkan
1. **Integrasi codebase UjianKu bersih:** Seluruh kode aplikasi, migrasi `0000`–`0005`, `data/kurikulum.json`, tes `tests/select.test.ts`, dan aset publik diimpor dari `rainox28/ujianku` tanpa `.env.local` maupun file materi lokal.
2. **Penambahan skill wajib ke-8:** Menambahkan `https://github.com/cloudflare/security-audit-skill` ke `AGENTS.md`, `CLAUDE.md`, `docs/TEAM_WORKFLOW.md`, dan `README.md`.
3. **Patch CVE kritis/tinggi & pasang `zod` (`package.json`, `package-lock.json`):**
   - Menambah `zod@^4.6.7` dan script `npm run typecheck`.
   - Memperbarui paket produksi yang rentan tanpa *breaking major jump*: `next` (`16.0.10` → `16.5.1`), `next-auth` (`5.0.0-beta.30` → `5.0.0-beta.32`), `@auth/drizzle-adapter` (`1.11.1` → `1.11.3`), `drizzle-orm` (`0.45.1` → `0.45.4`), `postcss` (`8.5.6` → `8.5.35`), dan `eslint-config-next` (`16.0.8` → `16.5.1`).
   - Kerentanan runtime produksi (`npm audit --omit=dev`) turun dari **25 CVE (5 kritis, 12 tinggi)** menjadi **0 kerentanan**.
4. **Hardening konfigurasi & perbaikan hygiene:**
   - `next.config.ts`: memasang header `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, dan `Permissions-Policy`.
   - `eslint.config.mjs`: mengabaikan `materi/**`, `downloads/**`, `data/**`, `scripts/**`, dan `coverage/**` agar `npm run lint` berjalan cepat.
   - `public/manifest.json`: menghapus komentar JS yang membuat manifest tidak valid JSON dan memperbarui identitas dasar EduHub.
   - `.env.example`: menambahkan placeholder variabel lingkungan EduHub (`JOB_RUNNER_SECRET`, `CLASS_INVITE_SECRET`, feature flags, batas kuota, `SEED_DEMO_PASSWORD`).
5. **Klien DB transaksional & kontrak bersama:**
   - `lib/db/index.ts`: menambah klien Neon WebSocket `Pool` lazy-initialized dengan helper `withTransaction(fn)` (`drizzle-orm/neon-serverless`) sambil mempertahankan ekspor `db` (`neon-http`) untuk kompatibilitas UjianKu klasik.
   - `types/eduhub.ts`: mendefinisikan kontrak TypeScript ketat bersama (`ApiResponse`, `MaterialSegment`, `UserPreferencesDTO`, `RewardsSummaryDTO`, `GenerationJobStatusDTO`, `PublicActivityItem`, `TopicObservationDTO`, `ClassroomSummaryDTO`, `ClassProgressSummaryDTO`).
   - `lib/api-response.ts`: helper standar `apiOk` & `apiError` dengan `requestId` dan `Cache-Control: private, no-store`.
6. **Stabilitas build/lint legacy (Next 16.5.1 / ESLint React 19):**
   - `app/exam/setup/page.tsx`, `app/exam/start/page.tsx`, `app/exam/result/page.tsx`: mengganti `window.location.href` internal ke `router.push(...)`, memindahkan update ref ke `useEffect`, dan membersihkan `setState` sinkron di dalam `useEffect` agar lolos `eslint-config-next@16.5.1` tanpa mengubah perilaku ujian klasik.
   - `components/home/LandingPage.tsx`: mengganti import Google Font `Caveat` pada 1 kata di landing legacy dengan `font-serif italic` agar `next build` deterministik tanpa error TLS Google Fonts.

### Hasil Verifikasi Nyata (`H0`)

| Perintah | Status | Ringkasan Output |
|---|---|---|
| `npm audit --omit=dev` | **LULUS (exit 0)** | `found 0 vulnerabilities` (seluruh dependensi runtime produksi bersih) |
| `npm run typecheck` | **LULUS (exit 0)** | `tsc --noEmit` nol error |
| `npm run lint` | **LULUS (exit 0)** | `eslint` nol error, nol warning |
| `npm test` | **LULUS (exit 0)** | `12/12` tes di `tests/select.test.ts` lulus (`200ms`) |
| `npm run build` | **LULUS (exit 0)** | Next.js `16.5.1` (Turbopack) kompilasi `4.2s`, `13/13` halaman statis dibangun |

### Keterbatasan yang Diketahui
- `npm audit` penuh (termasuk `devDependencies`) masih mencatat 12 kerentanan hanya di rantai dev tooling (`eslint` / `drizzle-kit`: `cross-spawn`, `minimatch`, `flatted`, `js-yaml`, `brace-expansion`, `picomatch`, `esbuild`), tidak ikut terpaket ke runtime produksi (`npm audit --omit=dev` = 0).
- Belum terhubung ke database staging live pada `H0`; migrasi aditif `0006`–`0008` dan tes DB transaksi dimulai pada `H1`–`Z2`.

### Tugas Terbuka Berikutnya
- **Dzaki:** `D1` (`🟡 SIAP DIKERJAKAN`) — perbaiki `app/layout.tsx` + pasang token EduHub di `app/globals.css` + buat aset SVG original karakter pendamping & komponen inti di `components/eduhub/`.
- **Hammad:** siap lanjut ke `H1` setelah `D1` selesai & di-ACC (atau lebih awal bila disepakati).

---

## Tugas `Z1` — Ekstraksi Materi Bersegmen & API Daftar/Hapus Materi (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-17
- **Pemilik:** Ziyad (Fitur / Backend / AI)
- **PR / Commit:** PR #1 (`e0fff24`, revisi `fb7a572`, merge ke `main` di `4c9b11f`)
- **Kebutuhan / Gate terkait:** `FR-03`, `FR-18` (parsial), `T04`

### Perubahan yang Diterapkan
1. **`lib/exam/material.ts`:**
   - Memperbaiki bug escape regex `\s` → `\\s` pada `xmlParagraphs()` sehingga teks dengan atribut `<w:t xml:space="preserve">` tidak lagi terbuang.
   - Menambahkan ekstraksi bersegmen `extractMaterialSegments(file)` (`ExtractedMaterialResult`) untuk halaman PDF (`mergePages: false`), slide PPTX, dan paragraf DOCX beserta offset `charStart`/`charEnd` dan metadata pemotongan jujur (`totalChars`, `usedChars`, `truncated`), sembari menjaga `extractMaterialText(file)` backward-compatible untuk `/api/upload` klasik.
   - Menambahkan `readZipEntry` berbasis streaming `entry.nodeStream("nodebuffer")` dengan batas ukuran dekompresi aktual anti-OOM (`MAX_UNZIPPED_BYTES`), pembersihan karakter kontrol C0 + C1 (`\u007F-\u009F`), serta konversi `<w:br/>`/`<a:br/>`/`<w:tab/>` menjadi run node agar tidak menempel.
2. **`app/api/materials/route.ts`:**
   - Menambahkan `GET /api/materials` wajib login (`401`), validasi `querySchema.strict()` (`limit` `1..100`), sortir deterministik, dan isolasi ketat `eq(materials.userId, userId)` memakai `apiOk`/`apiError` (`Cache-Control: private, no-store`).
3. **`app/api/materials/[id]/route.ts`:**
   - Menambahkan `DELETE /api/materials/[id]` wajib login (`401`), validasi UUID (`400`), dan penghapusan anti-IDOR `and(eq(materials.id, id), eq(materials.userId, userId))` (`404` bila tidak ada/bukan milik sendiri).
4. **`tests/material.test.ts`:**
   - Menambahkan 12 unit test (paragraf & offset, `xml:space="preserve"`, `<w:br/>`/`<w:tab/>`, karakter kontrol C0 & C1, slide PPTX, pemotongan `MAX_MATERIAL_CHARS`, file terlalu pendek, DOCX tanpa `word/document.xml`, arsip oversize, arsip korup, mismatch signature & format tak didukung, deteksi MIME+signature).

### Hasil Verifikasi Nyata (`Z1` — Commit `fb7a572` di Node `v24.11.1`)

| Perintah | Status | Ringkasan Output |
|---|---|---|
| `npm run typecheck` | **LULUS (exit 0)** | `tsc --noEmit` nol error |
| `npm run lint` | **LULUS (exit 0)** | `eslint` nol error, nol warning |
| `npm test` | **LULUS (exit 0)** | `24/24` tes lulus (`12` `material.test.ts` + `12` `select.test.ts`) |
| `npm run build` | **LULUS (exit 0)** | Next.js `16.5.1` kompilasi sukses; `ƒ /api/materials` & `ƒ /api/materials/[id]` terkompilasi |

### Catatan Lanjutan
- Rate limiting khusus `GET`/`DELETE /api/materials` ditambahkan Hammad pada `H1` (`lib/rate-limit.ts`).
- `Z2` tetap `🔒 TERKUNCI` sampai `H1` disetujui Hammad.

---

## Tugas `D1` — Fondasi Layout, Token Desain EduHub & Aset SVG Original (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-21
- **Pemilik:** Dzaki (Tampilan / UI / UX)
- **PR / Commit:** PR #2 (`e7fd757`, revisi `6ba4148`, `05013bd`, merge ke `main` di `fa183bb`)
- **Kebutuhan / Gate terkait:** Identitas visual universal (`Q06`), aksesibilitas dasar (WCAG 1.4.4, 1.4.11, `prefers-reduced-motion`)

### Perubahan yang Diterapkan
1. **`app/layout.tsx`:**
   - Menghapus `maximumScale: 1` dan `userScalable: false` agar pinch-zoom aktif (WCAG 1.4.4).
   - Memuat `Plus_Jakarta_Sans` & `Inter` via `next/font/google` (`display: "swap"`) dan memperbarui `themeColor` ke `#6346D9`.
2. **`app/globals.css`:**
   - Menghapus `@import url('https://fonts.googleapis.com/...')` yang memblokir render.
   - Menambahkan token semantik EduHub (`@theme inline` + `:root`), 5 aksen unit (`indigo`, `emerald`, `amber`, `sky`, `rose`), alias `--eduhub-background: var(--eduhub-bg)`, dan `--eduhub-border-strong: #8587A1` (`3.51:1` di `#FFFFFF`, `3.30:1` di `#F7F7FF`).
   - Mempertahankan seluruh kelas CSS UjianKu lama (`/exam/*`, `/dashboard`).
   - Menambahkan blok `@media (prefers-reduced-motion: reduce)` dan `[data-reduced-motion="true"]` dengan `--tw-translate-x: 0px !important; --tw-translate-y: 0px !important; transform: none !important;` agar lolos minifikasi LightningCSS di build produksi Tailwind v4.
3. **`public/eduhub/**`:**
   - Mengganti drone/robot cyber `pip-*.svg` (revisi `Q06`) dengan 5 SVG original karakter Rubah Penjelajah universal bersyal (`mascot-idle.svg`, `mascot-thinking.svg`, `mascot-encourage.svg`, `mascot-celebrate.svg`, `mascot-resting.svg`) — warna syal konsisten indigo `#6346D9`, garis `#167A4B`, pin bintang emas `#F8B83E`.
   - Menambahkan 5 SVG petualangan statis original (`icon-book.svg`, `icon-compass.svg`, `icon-flag.svg`, `icon-medal.svg`, `path-ribbon.svg`) bebas `<script>`/`foreignObject`/URL luar.
4. **`components/eduhub/**`:**
   - `AdventureButton.tsx`: tombol taktil `primary`/`secondary`/`ghost`/`destructive`, target sentuh `>=44px`, fokus keyboard jelas, `aria-busy`, transisi termasuk `translate`, dan border `secondary` memakai `--eduhub-border-strong`.
   - `EduMascot.tsx`: komponen `next/image` `unoptimized` untuk 5 ekspresi rubah penjelajah + opsi `decorative`.
   - `StateCards.tsx`: kartu `LoadingStateCard` (`role="status"`), `EmptyStateCard`, dan `ErrorStateCard` (`role="alert"` + tombol Coba Lagi).

### Hasil Verifikasi Nyata (`D1` — Commit `05013bd` di Node `v24.11.1`)

| Perintah / Cek | Status | Ringkasan Output |
|---|---|---|
| `npm run typecheck` | **LULUS (exit 0)** | `tsc --noEmit` nol error |
| `npm run lint` | **LULUS (exit 0)** | `eslint` nol error, nol warning |
| `npm test` | **LULUS (exit 0)** | `24/24` tes lulus (`12` `material.test.ts` + `12` `select.test.ts`) |
| `npm run build` | **LULUS (exit 0)** | Next.js `16.5.1` (Turbopack) kompilasi sukses, `13/13` halaman statis dibangun |
| Cek CSS produksi (`.next/static/chunks/0s7-1es0370i9.css`) | **LULUS** | Kedua blok `.eduhub-tactile-press:active` memuat `--tw-translate-x:0px!important;--tw-translate-y:0px!important;transform:none!important` dan `--eduhub-border-strong:#8587a1` |
| Audit kontras WCAG | **LULUS** | Pasangan teks `4.84:1`–`15.12:1` (AA); `--eduhub-border-strong` `3.51:1` (`#FFFFFF`) & `3.30:1` (`#F7F7FF`) (1.4.11) |

### Keterbatasan yang Diketahui
- Audit screenshot visual langsung (`360px` & `1440px`) serta regresi visual `/exam/setup` & `/dashboard` tidak dijalankan otomatis di lingkungan CLI; cek visual penuh dilanjutkan pada `D2` & `D6`.
- `metadata.title` & `metadata.description` di `app/layout.tsx` masih menyebut `"UjianKu"` dan diperbarui saat `D2`.
- `Z2` dan `D2` tetap `🔒 TERKUNCI` sampai **`H1`** (`🟡 SIAP DIKERJAKAN`) disetujui Hammad.

---

## Tugas `H1` — Migrasi Database Aditif `0006`–`0008`, Otorisasi DB & Proxy Rute (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-21
- **Pemilik:** Hammad (Leader)
- **Kebutuhan / Gate terkait:** `09_DATABASE.md`, `11_SECURITY_PRIVACY.md`, prasyarat `Z2` & `D2`

### Perubahan yang Diterapkan
1. **Migrasi aditif Drizzle `0006`–`0008` (`lib/db/schema.ts`, `lib/db/migrations/`):**
   - `0006_eduhub_foundation.sql`: `user_capabilities`, `user_preferences`, `source_snapshots`, `generation_jobs`, `audit_events`.
   - `0007_eduhub_adventures.sql`: `adventures`, `adventure_versions`, `topics`, `topic_edges`, `nodes`, `items`, `node_items`, `issue_reports`, serta FK `generation_jobs.adventure_id` & `generation_jobs.result_version_id`.
   - `0008_eduhub_learning_classrooms.sql`: `classrooms`, `class_invites` (unik digest + 1 kode aktif per kelas), `class_memberships`, `class_publications`, `learning_contexts` (CHECK mode + partial unique index + composite FK `(version_id, publication_id)`), `recovery_missions`, `activity_sessions` (CHECK XOR target + unik `(context_id, request_key)` + partial unique `legacy_exam_id`), `activity_item_results`, `node_progress`, `topic_evidence`, `xp_ledger`, `learning_days`.
   - Nol perubahan destruktif terhadap 9 tabel UjianKu lama; seluruh tabel baru memakai `timestamptz`, `date` (streak lokal), `jsonb`, `CHECK`, dan composite FK lintas versi.
   - `issue_reports_version_item_fk` diset `ON DELETE CASCADE` (bukan `SET NULL` karena `version_id` `NOT NULL`).
2. **Guard otorisasi DB (`lib/authz/`):**
   - `lib/authz/errors.ts`: `AuthzError`, `isValidUuid`, `safeInternalRedirectPath` (anti open-redirect).
   - `lib/authz/policy.ts`: evaluator kebijakan murni (tanpa I/O DB) untuk kapabilitas guru, keanggotaan kelas aktif/cabut/arsip, pemilik kelas, dan konteks belajar pribadi vs kelas.
   - `lib/authz/index.ts`: guard langsung ke DB (`hasCapability`, `requireTeacherCapability`, `getActiveClassroomMembership`, `requireClassroomMember`, `requireClassroomOwner`, `requireLearningContextAccess`, `authzErrorResponse`) yang kompatibel dengan `db` maupun `tx` (`DbTx`).
3. **Rate limit & proteksi rute (`lib/rate-limit.ts`, `lib/auth.ts`, `proxy.ts`):**
   - `lib/rate-limit.ts`: menambah `extractClientIpFromHeaders(headers)` dan batas `loginPerIp` (`30/15m`), `materialsRead` (`60/m`), `materialsWrite` (`20/j`), `adventureGenerate` (`10/j`), `classJoin` (`10/15m`), `activitySubmit` (`120/j`), `issueReport` (`20/j`).
   - `lib/auth.ts`: memasang rate limit IP `login-ip:${ip}` sebelum kueri DB pada `Credentials.authorize`.
   - `proxy.ts`: melindungi `/dashboard`, `/learn`, `/teacher`, `/settings` (dengan redirect `/login?next=<path-aman>`). Redirect default pasca-login tetap `/dashboard` sampai rute `/learn` dibuat di `D2`.
4. **Unit test (`tests/authz.test.ts`):**
   - Menambah 6 unit test (validasi UUID, anti open-redirect, kapabilitas guru, anggota dicabut/arsip, pemilik kelas, dan isolasi konteks belajar pribadi vs kelas).

### Hasil Verifikasi Nyata (`H1`)

| Perintah / Cek | Status | Ringkasan Output |
|---|---|---|
| `drizzle-kit migrate` (Neon PostgreSQL `18.7`) | **LULUS (exit 0)** | `9` migrasi (`0000`–`0008`) terpasang pada DB kosong; `34` tabel `public` terbentuk |
| Smoke transaksi `neon-serverless` `Pool` (rollback) | **LULUS** | `capCheckFailed: true`, `skipLockedOk: true`, `ctxCheckFailed: true`, `dupPersonalFailed: true`, `crossVerFailed: true`, `LEFTOVER_SMOKE_ROWS: 0` |
| `npm run typecheck` | **LULUS (exit 0)** | `tsc --noEmit` nol error |
| `npm run lint` | **LULUS (exit 0)** | `eslint` nol error, nol warning |
| `npm test` | **LULUS (exit 0)** | `30/30` tes lulus (`6` `authz` + `12` `material` + `12` `select`) |
| `npm run build` | **LULUS (exit 0)** | Next.js `16.5.1` (Turbopack) sukses, `13/13` halaman statis, `ƒ Proxy (Middleware)` |

### Permintaan Serah Terima Antarmuka (Interface Handoff Request) & Catatan
- **Ziyad (`Z2`, pemilik `app/api/materials/**`):** sambungkan `limitCaller(request, "materialsRead", userId)` pada `GET /api/materials` dan `limitCaller(request, "materialsWrite", userId)` pada `DELETE /api/materials/[id]`.
- **Dzaki (`D2`, pemilik login/register UI):** arahkan redirect default pasca-login ke `/learn` setelah halaman `/learn` tersedia; selaraskan dengan `proxy.ts`.
- **Keterbatasan jujur:** smoke klik browser `/exam/*` & `/dashboard` terhadap server hidup belum dijalankan di CLI; `.env.local` tidak dibuat otomatis oleh agent agar kredensial tetap terkelola di luar disk repo.
- **Keputusan UploadThing (`Q13` diperbarui 2026-12-21):** Hammad menyetujui pemakaian UploadThing untuk **seluruh** media/avatar & file materi unggahan (PDF/DOCX/PPTX `<=10MB`) dengan kontrol keamanan penuh (akses privat/signed URL, middleware auth, MIME+magic-bytes, sinkron hapus `UTApi.deleteFiles`). Pemasangan dependensi `uploadthing`, migrasi aditif `0009` (`storage_key` nullable), dan route `/api/uploadthing` dikerjakan terpisah setelah `H1` & rotasi kredensial.
- **Tugas terbuka berikutnya:** **`Z2`** (Ziyad) dan **`D2`** (Dzaki) dibuka (`🟡 SIAP DIKERJAKAN`).

---

## Integrasi Storage UploadThing (`Q13` + Migrasi `0009`) (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-23
- **Pemilik:** Hammad (Leader)
- **Kebutuhan / Gate terkait:** Keputusan `Q13`, `09_DATABASE.md`, `11_SECURITY_PRIVACY.md`

### Perubahan yang Diterapkan
1. **Dependensi & Patch CVE (`package.json`, `package-lock.json`):**
   - Memasang `uploadthing@^7.7.4` dan `@uploadthing/react@^7.3.3`.
   - Menambahkan npm `overrides` (`effect: ^3.22.6`, `@effect/platform: ^0.97.2`) untuk menutup 5 CVE transitif (4 high, 1 moderate) sehingga `npm audit --omit=dev` tetap **`0 vulnerabilities`**.
2. **Migrasi aditif `0009_eduhub_storage_keys.sql` (`lib/db/schema.ts`, `lib/db/migrations/`):**
   - Menambahkan kolom nullable `users.image_key`, `materials.storage_key`, `materials.mime_type`, `materials.byte_size` (`CHECK >= 0`), dan `source_snapshots.storage_key`.
   - Diterapkan ke Neon PostgreSQL `18.7` (`10` migrasi `0000`–`0009` aktif).
3. **Layanan storage & endpoint (`lib/storage/*`, `app/api/uploadthing/*`, `app/api/upload/route.ts`):**
   - `lib/storage/config.ts`: validator murni `isValidStorageKey`, `normalizeStorageKeys`, `sanitizeUploadFileName`, `clampSignedUrlTtl`, `isUploadThingConfigured`.
   - `lib/storage/uploadthing.ts`: `uploadStudyMaterialFile` (`contentDisposition: "attachment"`, opt-in `UPLOADTHING_PRIVATE_ACL=true`), `deleteStoredFiles`, `createSignedFileAccessUrl`.
   - `lib/storage/client.ts`: helper React bertipe `useUploadThing` & `uploadFiles` untuk frontend (`D2`–`D5`).
   - `app/api/uploadthing/core.ts` & `route.ts`: FileRouter dengan `avatarUploader` (PNG/JPEG/WEBP `<=2MB`, otomatis update `users.image`/`imageKey` & hapus avatar lama + rollback jika DB gagal), `generalMediaUploader` (`<=4MB`), dan `studyMaterialUploader` (PDF/DOCX/PPTX `<=10MB` diverifikasi di middleware), semuanya wajib login (`auth()`) dan rate limit (`limitCaller`).
   - `app/api/upload/route.ts`: validasi magic-bytes & ekstraksi teks dulu via `extractMaterialText(file)` sebelum upload ke UploadThing; rollback hapus file UploadThing jika insert DB gagal; respons legacy `{ success, data }` tetap kompatibel mundur.
4. **CSP, Rate Limit & Kontrak (`next.config.ts`, `lib/rate-limit.ts`, `types/eduhub.ts`, `.env.example`):**
   - Memperluas CSP `img-src`/`connect-src` dan `images.remotePatterns` untuk domain UploadThing (`utfs.io`, `*.ufs.sh`, `*.ingest.uploadthing.com`).
   - Menambahkan kuota `mediaUpload` (`20/jam`) di `lib/rate-limit.ts`, `hasRawFile?: boolean` & `StoredFileSummary` di `types/eduhub.ts`, serta `UPLOADTHING_PRIVATE_ACL=false` di `.env.example`.
5. **Unit test (`tests/storage.test.ts`):**
   - Menambahkan 5 unit test validator kunci storage, deduplikasi, sanitasi nama file, batas TTL signed URL, dan deteksi konfigurasi.

### Hasil Verifikasi Nyata (`Q13` UploadThing)

| Perintah / Cek | Status | Ringkasan Output |
|---|---|---|
| `npm audit --omit=dev` | **LULUS (exit 0)** | `found 0 vulnerabilities` (termasuk `uploadthing@7.7.4` + override `effect`) |
| `drizzle-kit migrate` (Neon PG `18.7`) | **LULUS (exit 0)** | `0009_eduhub_storage_keys.sql` terpasang (`10` migrasi `0000`–`0009`) |
| Smoke live UploadThing (`UTApi`) | **LULUS** | `getUsageInfo`, `uploadFiles` (`20B`), `generateSignedURL`, & `deleteFiles` (`deletedCount: 1`) berhasil; free tier menolak `acl=private` (`400`, ditangani via `UPLOADTHING_PRIVATE_ACL=false`) |
| `npm run typecheck` | **LULUS (exit 0)** | `tsc --noEmit` nol error |
| `npm run lint` | **LULUS (exit 0)** | `eslint` nol error, nol warning |
| `npm test` | **LULUS (exit 0)** | `35/35` tes lulus (`5` `storage` + `6` `authz` + `12` `material` + `12` `select`) |
| `npm run build` | **LULUS (exit 0)** | Next.js `16.5.1` (Turbopack) sukses, `14/14` halaman statis, `ƒ /api/upload` & `ƒ /api/uploadthing` |

### Serah Terima & Keterbatasan Jujur
- **Ziyad (`Z2` — `🟡 SIAP DIKERJAKAN`):** sambungkan `deleteStoredFiles([deleted.storageKey])` + `materialsWrite` pada `DELETE /api/materials/[id]`, dan `materialsRead` + `hasRawFile: Boolean(row.storageKey)` pada `GET /api/materials`.
- **Dzaki (`D2` — `🟡 SIAP DIKERJAKAN`):** `useUploadThing` dari `@/lib/storage/client` siap dipakai pada `/settings` (avatar opsional) dan tampilkan peringatan privasi jujur untuk dokumen unggahan.
- **Keterbatasan paket gratis UploadThing:** `acl: "private"` hanya tersedia di paket berbayar UploadThing; aktifkan `UPLOADTHING_PRIVATE_ACL=true` setelah upgrade paket. Pastikan rotasi password Neon dan token UploadThing sebelum staging/produksi.

---

## Tugas `D2` — Landing Page EduHub, Shell Belajar `/learn` & Halaman `/settings` (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-23
- **Pemilik:** Dzaki (Tampilan / UI / UX) + serah terima redirect pasca-login oleh Hammad
- **PR / Commit:** PR #3 (`75d8a7c`, revisi `e15098a`, merge ke `main` di `638f862`)
- **Kebutuhan / Gate terkait:** `FR-01`, `FR-02`, `FR-16`, `FR-18` (parsial)

### Perubahan yang Diterapkan
1. **Landing Page & Metadata (`app/page.tsx`, `app/layout.tsx`):**
   - Membangun Landing Page EduHub universal non-IT dengan `EduMascot`, pratinjau jalur belajar, 4 langkah jujur, pilihan mode belajar (Mandiri, UjianKu Klasik, Guru/Kelas), dan catatan transparansi AI & privasi (menghapus klaim palsu `"< 5s Generate AI"` & deskripsi terpotong `"..."`).
   - Memperbarui `metadata` utama ke EduHub; seluruh link mengarah ke rute valid.
2. **Shell & Komponen Dasar (`components/eduhub/AppShell.tsx`, `WorldCard.tsx`, `RewardPill.tsx`, `ProgressBar.tsx`, `client-api.ts`):**
   - `AppShell.tsx` responsif (`hidden md:flex` sidebar desktop vs `flex md:hidden` bottom nav 4 menu mobile) sehingga hanya satu navigasi masuk urutan Tab keyboard.
   - `ProgressBar.tsx` (ARIA progressbar, 5 aksen unit), `RewardPill.tsx` (kontras WCAG AA), dan `WorldCard.tsx` tanpa nested button.
3. **Halaman `/learn` & `/settings` (`app/learn/*`, `app/settings/page.tsx`, `LearnHomeClient.tsx`, `SettingsClient.tsx`):**
   - `/learn`: state Loading, Kosong, Error + Coba Lagi, ringkasan XP/streak dengan fallback jujur sebelum `Z2`, jumlah materi dari `GET /api/materials`, dan akses cepat UjianKu klasik.
   - `/settings`: unggah avatar opsional via `useUploadThing("avatarUploader")`, switch aksesibel `Kurangi Gerakan` (`data-reduced-motion`) & `Efek Suara`, pemilih Zona Waktu IANA (+ fallback `<option>` kustom), pemberitahuan privasi/PII, daftar materi pribadi & dialog konfirmasi hapus dengan manajemen fokus keyboard penuh (`Escape`, kembali ke pemicu atau `#heading-pustaka`).
4. **Serah terima lintas file Hammad:**
   - `proxy.ts`, `app/login/page.tsx`, `components/auth/LoginForm.tsx`, `components/auth/RegisterForm.tsx`: mengalihkan redirect default pasca-login/register ke `/learn` sambil menghormati parameter `?next=` yang tervalidasi `safeInternalRedirectPath`.
   - `lib/metadata.ts`: menyelaraskan `siteConfig` global ke identitas EduHub.

### Hasil Verifikasi Nyata (`D2` + Handoff Hammad)

| Perintah | Status | Ringkasan Output |
|---|---|---|
| `npm run typecheck` | **LULUS (exit 0)** | `tsc --noEmit` nol error |
| `npm run lint` | **LULUS (exit 0)** | `eslint` nol error, nol warning |
| `npm test` | **LULUS (exit 0)** | `35/35` tes lulus |
| `npm run build` | **LULUS (exit 0)** | Next.js `16.5.1` (Turbopack) sukses, `16/16` halaman statis termasuk `/`, `/learn`, `/settings` |

### Catatan Lanjutan
- `H2` dan `D3` tetap `🔒 TERKUNCI` sambil menunggu **`Z2`** (Ziyad) disetujui Hammad.
- Setelah `Z2` merge (`hooks/eduhub/useMe.ts`, `/api/me/preferences`, `/api/me/rewards`), `LearnHomeClient.tsx` & `SettingsClient.tsx` otomatis aktif sinkron ke server (sudah memakai endpoint kontrak resmi).

---

## Tugas `Z2` — API Profil/Preferensi, Hadiah XP, Seed Demo & Wiring Materi (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-23
- **Pemilik:** Ziyad (Fitur / Backend / AI)
- **PR / Commit:** PR #4 (`e4fdf97`, revisi `ca75a2b`, `d60e06c`, merge ke `main` di `2033b26`)
- **Kebutuhan / Gate terkait:** `FR-16`, `FR-18`, `14_CONTENT_DEMO.md`, serah terima `H1` + UploadThing `Q13`

### Perubahan yang Diterapkan
1. **`app/api/me/preferences/route.ts` & `app/api/me/rewards/route.ts`:**
   - `GET/PATCH /api/me/preferences`: wajib login (`401`), validasi Zod `.strict()` (`locale`, timezone IANA valid, `reducedMotion`, `soundEnabled`), menolak body kosong, upsert idempoten.
   - `GET /api/me/rewards`: menghitung total XP dari `xp_ledger`, streak hari lokal dari `learning_days` sesuai zona waktu preferensi (default `Asia/Jakarta`), dan 20 entri terbaru.
2. **`lib/progression/rewards.ts` & `hooks/eduhub/useMe.ts`:**
   - Helper murni validasi IANA timezone, perhitungan hari lokal/streak, `buildXpEventKey`, `xpAwardForEvent` (dedupe key & `DAILY_XP_CAP = 300`), serta hook `useMe` dengan `try/catch` + `AbortSignal`.
3. **`scripts/seed-eduhub.ts`:**
   - Seed idempoten (fixed UUID, `bcrypt` cost 12 dari `SEED_DEMO_PASSWORD`, `CLASS_INVITE_SECRET` fail-fast min 16 + HMAC-SHA256, `class_invites` tidak menduplikasi kode aktif kecuali `--rotate-invite`, `learning_days` sinkron ke baris `xp_ledger`, kunci PG seimbang `a`/`b`/`c`/`d`, `naraSession1` konsisten `optionId: "c"`).
4. **Serah terima `H1` + `Q13` (`app/api/materials/**`):**
   - Memasang `limitCaller(..., "materialsRead"/"materialsWrite", userId)`, `hasRawFile: Boolean(row.storageKey)` tanpa membocorkan `storageKey`, serta `deleteStoredFiles([deleted.storageKey])` saat hapus materi.
5. **`tests/rewards.test.ts`:**
   - 11 unit test timezone, streak, dedupe hari, `buildRewardsSummary`, `buildXpEventKey`, dan `xpAwardForEvent`.

### Hasil Verifikasi Nyata (`Z2` — Commit `d60e06c`)
- Live seed `node scripts/seed-eduhub.ts` dijalankan 2x pada Neon PG `18.7`: jumlah baris identik 100% di 22 tabel (`users: 4`, `items: 18`, `class_invites: 1` aktif, `xp_ledger: 1`, `learning_days: 1`, hash `$2b$12$`, `naraSession1` `optionId: "c"`).
- `lint` (`0`), `test` (`46/46`), `build` (`0`), `typecheck` (`0`).

---

## Tugas `H2` — Kontrak Draft/Job/Peta, Feature Flags, Kuota Harian & Keamanan Job Runner (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-23
- **Pemilik:** Hammad (Leader)
- **Membuka kunci:** `Z3` (Ziyad) dan `D3` (Dzaki)

### Perubahan yang Diterapkan
1. **Finalisasi kontrak bersama (`types/eduhub.ts`):**
   - Menambahkan DTO lengkap untuk `Z3` & `D3`: `GenerateAdventureSource`, `GenerateAdventureRequestDTO`, `GenerateAdventureAcceptedDTO`, `ItemVerificationStatus`, `ItemPoolKind`, `DraftTopicDTO`, `DraftNodeDTO`, `DraftItemDTO` (khusus pemilik draft), `AdventureDraftDTO`, `PatchAdventureDraftRequestDTO`, `ActivateAdventureRequestDTO`/`ResponseDTO`, `JobRunnerBatchSummaryDTO`, serta `JourneyMapNodeDTO` & `JourneyMapDTO` (publik tanpa kunci jawaban).
2. **Feature flags & konfigurasi runner (`lib/feature-flags.ts`):**
   - Helper murni env-injectable: `isGenerationEnabled`, `isTeacherModeEnabled`, `getGenerationQuotas` (`EDUHUB_GEN_MAX_PER_USER_DAY` 1..100 default 5, `EDUHUB_GEN_MAX_GLOBAL_DAY` 1..10.000 default 100), dan `getJobRunnerConfig` (`maxBatchSize`, `leaseDurationSec`, `maxAttempts`).
3. **Autentikasi constant-time Job Runner (`lib/authz/job-runner.ts`, diekspor via `lib/authz/index.ts`):**
   - `extractJobRunnerToken`, `verifyJobRunnerSecret` (SHA-256 + `crypto.timingSafeEqual`, fail-closed bila secret `< 16` karakter atau kosong), dan `requireJobRunnerRequest` (mendukung `x-job-runner-secret` atau `Authorization: Bearer`).
4. **Kuota harian generate AI (`lib/rate-limit.ts`):**
   - Menambahkan `checkGenerationDailyQuotas(userId)` berbasis `rate_limits` (cek kuota harian per-user dulu agar satu akun tidak membakar kuota global, lalu cek kuota global; mengembalikan amplop `apiError(429, "RATE_LIMITED", ...)` dengan `Retry-After`).
5. **Unit test (`tests/h2-security.test.ts`):**
   - 4 unit test feature flag, batas kuota/runner config, fail-closed `verifyJobRunnerSecret`, dan `requireJobRunnerRequest`.

### Hasil Verifikasi Nyata (`D2 + Z2 + H2` di `main`)

| Perintah | Status | Ringkasan Output |
|---|---|---|
| `npm run typecheck` | **LULUS (exit 0)** | `tsc --noEmit` nol error |
| `npm run lint` | **LULUS (exit 0)** | `eslint` nol error, nol warning |
| `npm test` | **LULUS (exit 0)** | `50/50` tes lulus (`6` `authz` + `4` `h2-security` + `12` `material` + `11` `rewards` + `12` `select` + `5` `storage`) |
| `npm run build` | **LULUS (exit 0)** | Next.js `16.5.1` (Turbopack) sukses, `16/16` halaman statis, seluruh rute `D2`/`Z2`/`UploadThing` aktif |

### Catatan & Tugas Terbuka Berikutnya
- **Pengingat operasional:** Pastikan rotasi password Neon dan token/secret UploadThing sebelum staging/produksi, serta set `UPLOADTHING_PRIVATE_ACL=true` bila memakai paket UploadThing berbayar.
- **`Z3` (Ziyad)** dan **`D3` (Dzaki)** kini **`🟡 SIAP DIKERJAKAN`**.
---

## Desain EduHub + `Z3`–`Z5` / `D3`–`D5` (`🟠 MENUNGGU CEK HAMMAD`)

- **Tanggal:** 2026-12-23
- **Dikerjakan untuk:** Hammad (izin melewati urutan tugas dan mengubah file Dzaki dicatat di `docs/15`)

### Yang dikerjakan
1. **Mesin belajar:** peta, sesi pelajaran/latihan/tantangan, penilaian di server, XP sekali per aktivitas, bukti per topik, misi pemulihan (`lib/assessment`, `lib/progression`, `lib/adventure`).
2. **Pembuat petualangan:** lima tahap AI dengan skema ketat, soal rusak dan kembar dibuang, coba ulang, batal, dan kuota (`lib/ai`, `lib/jobs`).
3. **Kelas dan studio guru:** kode gabung, tinjau dan ubah draft, bagikan, progres per murid dan per topik, keluarkan murid, tutup tugas (`lib/classroom`, `app/teacher`).
4. **Profil dan peringkat:** pilih kelas, peringkat mingguan tiga cakupan, bisa dimatikan. Migrasi aditif `0010_eduhub_learner_profiles.sql`.
5. **Tampilan:** landing, masuk/daftar, mapel, bab dari `data/kurikulum.json`, pustaka, bikin petualangan, peta, pemutar aktivitas, peringkat, kelas, profil, studio guru, dan halaman atur ujian klasik. Ilustrasi original ada di `public/eduhub`.

### Hasil verifikasi (lokal, PostgreSQL 16, AI tiruan)

| Pemeriksaan | Hasil |
|---|---|
| `npx tsc --noEmit`, `npm run lint`, `npm run build` | Lulus |
| `npm test` | 60/60 |
| Uji API terhadap server lokal (akses silang akun, kumpul ganda, XP ganda, undangan, publikasi) | 77/77 |
| Klik alur murid dan guru di browser, 1280px dan 390px | Lulus, tanpa error konsol |

### Belum diuji atau belum ada
- Keluaran Gemini asli, UploadThing, login Google, dan Neon. Uji lokal memakai penggantinya.
- Migrasi `0010` belum dijalankan di database bersama.
- Pengingat belajar, hapus akun mandiri, tenggat tugas, dan penjadwal job.

---

## Dashboard superadmin dan daftar lewat Google (`🟠 MENUNGGU CEK HAMMAD`)

- **Tanggal:** 2026-12-24
- **Isi:** `/admin`, `lib/traffic`, `POST /api/traffic`, `GET /api/admin/overview`, `scripts/superadmin.ts`, migrasi `0011_eduhub_traffic_superadmin.sql`, `components/auth/GoogleSignIn.tsx`.
- **Verifikasi:** `tsc`, `lint`, `build`, dan `npm test` (65/65) lulus. Angka dashboard dicocokkan dengan isi database lokal; murid biasa mendapat 404 dari API.
- **Belum diuji:** login Google sungguhan, karena kuncinya belum ada.

## Hitungan pengguna, riwayat UjianKu, dan grup chat kelas (`🟠 MENUNGGU CEK HAMMAD`)

- **Tanggal:** 2026-12-24
- **Isi:** `lib/traffic/people.ts`, `lib/exam/{history,weak-concepts}.ts`, `components/eduhub/ExamHistory.tsx`, `lib/classroom/{chat,chat-rules}.ts`, `components/eduhub/ClassChat.tsx`, `hooks/eduhub/useClassChat.ts`, `app/api/classes/[id]/chat`, migrasi `0012_eduhub_class_chat.sql`.
- **Verifikasi:** `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, 36 cek API chat dan 77 cek API lama di Postgres lokal, serta layar 1280, 390, dan 360 px.
- **Belum dicek:** Neon asli dan beban chat dengan banyak kelas sekaligus. Migrasi `0010` sampai `0012` belum dijalankan di Neon.

## Desain dikunci dan tugas tim diperbarui

- **Tanggal:** 2026-12-24, atas permintaan Hammad
- **Isi:** `docs/DESAIN_TERKUNCI.md`, 39 gambar layar di `docs/desain`, dan pembaruan `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/TASK_BOARD.md`, serta `docs/TEAM_WORKFLOW.md`. Tidak ada perubahan kode.

---

## Tugas `H3` — Integrasi Redesign, Migrasi `0010`–`0012`, Layanan Live & Audit Keamanan (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-24 – 2026-12-27
- **Pemilik:** Hammad (Leader)
- **Branch / Merge:** PR #5 (`4673c84`), PR #6 (`9d28899`), `500fed9`, `b0e449a`, `02f772c`, `a26cd28` (tanpa `Claude outputs/` & `data/kurikulum-1.json`)

### Perubahan & Verifikasi yang Diselesaikan
1. **Migrasi Neon PG `18.7` (`0010`–`0012`):** `npx drizzle-kit migrate` lulus (`13` migrasi aktif, `39` tabel `public`; terverifikasi `learner_profiles`, `traffic_daily`, `traffic_visitors`, `class_messages`, `class_message_reports`, `classrooms.chat_enabled`, `class_memberships.chat_muted_at`, `class_memberships.chat_read_at`).
2. **Audit keamanan & kompatibilitas UjianKu klasik (`H3` langkah 5):**
   - Nol kebocoran kunci jawaban di proyeksi aktivitas (`toPublicItem`), peta belajar, maupun draft (pemilik saja); `CHALLENGE` menolak `/check` (`409`).
   - Isolasi kelas, chat kelas, superadmin (`/admin`, `/api/admin/**` → `404` non-superadmin), dan `/api/traffic` terverifikasi; UjianKu klasik (`/exam/*`, `/api/generate-questions`, `/api/exams/[id]/submit`, `/api/results/[id]`) tetap utuh.
   - **4 tambalan keamanan kecil/sedang (tanpa mengubah tampilan terkunci):**
     - `app/api/generations/[id]/retry/route.ts`: cek `assertNoActiveJob(userId)` + `checkGenerationDailyQuotas(userId)` sebelum retry.
     - `app/api/activities/[id]/check/route.ts` & `lib/rate-limit.ts`: tambah kuota `activityCheck` (`300/jam`) untuk mencegah spam transaksi `FOR UPDATE`.
     - `lib/progression/leaderboard.ts`: kecualikan seluruh `user_capabilities` (`teacher` & `superadmin`) dari papan peringkat murid.
     - `app/api/admin/chat-reports/[messageId]/route.ts`: cek keberadaan pesan (`404`) dan catat `audit_events` (`admin.chat.delete` / `admin.chat.dismiss_report`).
3. **Kebersihan repo:** menambahkan `/Claude outputs/` dan `/data/kurikulum-1.json` ke `.gitignore` agar tidak pernah ikut ter-commit.

### Penyelesaian Sisa Langkah `H3` (2026-12-27)
- **Login Google & Gemini live:** adapter Auth.js (`lib/auth.ts`) tersambung ke `users`/`accounts`/`sessions`/`verificationTokens`, model bawaan diperbarui ke `gemini-3.5-flash-lite` (live-verified JSON schema & `thinkingConfig`), serta terverifikasi di Neon (`google_accounts: 1`, `ready_jobs: 1`, `adventures: 2`).
- **Superadmin aktif:** `node scripts/superadmin.ts hello@hammad.studio` lulus (`exit 0`, terverifikasi di tabel `user_capabilities` Neon, 2026-12-27).
- **Kebijakan `Z8` ditetapkan:** retensi pesan chat kelas `90 hari` (pesan terlapor ditahan sampai selesai) dan penjadwal `POST /api/internal/jobs/run` via cron eksternal `1–5 menit` (`x-job-runner-secret`) + fallback `/advance`.

---

## Landing lengkap, gerak baru, bahasa Inggris, dan desain disamakan (`🟠 MENUNGGU CEK HAMMAD`)

- **Tanggal:** 2026-12-24, atas permintaan Hammad
- **Landing:** bagian *Cocok buat siapa* dan *Materinya dari mana*, header yang mengecil dan menandai bagian aktif, footer sesuai desain. `ScrollMotion.tsx` dan `trail.svg` diganti `components/eduhub/Reveal.tsx`, `components/home/Parallax.tsx`, dan `LandingTrail.tsx`.
- **Gerak:** 9 gerak rubah baru di `public/eduhub`, animasi sorot di `app/globals.css`. Semuanya berhenti kalau gerak dikurangi.
- **Bahasa Inggris:** `lib/i18n/**`, `components/i18n/**`, alamat `/en` dan `/id`, dan `tests/i18n.test.ts`.
- **Desain:** papan Claude Design dan gambar di `docs/desain` disamakan dengan aplikasi.
- **Database:** tidak ada migrasi baru.
- **Verifikasi:** typecheck, lint, `npm test` (73/73), build, 77 cek API belajar dan 36 cek API chat di Postgres lokal, serta semua layar dalam bahasa Inggris di 1280, 390, dan 360 px.
- **Belum diuji:** hasil Gemini dalam bahasa Inggris dan login Google, karena kuncinya belum ada. Judul bab dari buku Kemendikdasmen tetap berbahasa Indonesia.

---

## Tugas `D6` — Cocokkan Aplikasi dengan Desain Terkunci (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-24
- **Pemilik:** Dzaki (Tampilan / UI / UX) + serah terima 2 kunci i18n oleh Hammad
- **PR / Commit:** PR #7 (`9c8a071`, revisi `906d6ba`, merge ke `main` di `385d091`)
- **Membuka kunci:** `D7` (Dzaki)

### Perubahan yang Diterapkan
1. **Perbaikan bedah 11 komponen UI (`components/eduhub/**`, `components/home/LandingPage.tsx`) tanpa mengubah desain terkunci:**
   - Transisi Tailwind CSS v4: `transition-[translate]` pada `SwitchRow` (`ui.tsx`) & tautan footer (`LandingPage.tsx`), `transition-[rotate]` pada `ChevronDown` (`SubjectClient.tsx`).
   - Responsivitas `360px` anti-overflow: `AppShell.tsx` (`px-0.5` + `truncate`), `SubjectClient.tsx` (`min-w-0 break-words`), `ExamHistory.tsx` (`flex-wrap`, `min-w-0`), `ActivityPlayer.tsx` (`clamp(26px,7.5vw,38px)`), `GradePicker.tsx` (`min-w-0`).
   - Konsistensi i18n: `msg(...)` pada 3 `SideLink` di `AppShell.tsx` (hapus double-translate sambil menjaga pelacakan AST `tests/i18n.test.ts`), `t("selesai")` (`GenerationClient.tsx`), `t("tepat")` (`ReviewClient.tsx`).
   - Cleanup `<dialog>` native saat unmount pada `ConfirmDialog.tsx` dan `ClassChat.tsx`.
2. **Serah terima i18n oleh Hammad (`lib/i18n/en.ts`, `GenerationClient.tsx:222`, `TeacherClass.tsx:206`):**
   - Menambahkan `"menunggu": "waiting"` dan `"ditutup": "closed"` ke `lib/i18n/en.ts` serta menyambungkan `t("menunggu")` dan `t("ditutup")`.
3. **Verifikasi:** `typecheck` (`0`), `lint` (`0`), `npm test` (`73/73` termasuk `tests/i18n.test.ts`), `build` (`28/28`), plus bukti `25/25` anti-overflow rute publik & `10` screenshot `360px`/`1440px` di PR #7. Cek visual layar ber-login dilanjutkan lewat Vercel Preview saat `D7`.

---

## Tugas `D7` — Aksesibilitas & Gerak (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-24
- **Pemilik:** Dzaki (Tampilan / UI / UX) + ACC Pilihan A kontras `.eh-disc-done` oleh Hammad
- **PR / Commit:** PR #8 (`fab7087`, merge ke `main` di `910cb27`)
- **Catatan kunci:** `D8` tetap `🔒 TERKUNCI` hingga `Z7` disetujui.

### Perubahan yang Diterapkan
1. **Reduced-motion penuh & target sentuh (`app/globals.css`):**
   - Menambahkan `min-width: 44px` pada `.eh-seg > button` agar 7 tombol angka `/exam/setup` di `360px` lulus `>=44px`.
   - Mematikan animasi dekoratif/berulang (`eh-float`, `eh-drift`, `eh-hang`, `eh-hop`, `eh-medal`, `eh-ring`, `eh-rail`, `eh-bob`, `eh-fox-idle`), menyembunyikan konfeti (`.eh-bit`, `.eh-burst`), dan menetralkan `:active`/`:hover` (`eh-btn:active`, `eh-btn-sm:active`, `button.eh-disc:active`, `.eh-option:hover`, `.eh-book`, serta blok terpisah `.eh-isle { translate: none !important }` agar aman dari LightningCSS) pada `@media (prefers-reduced-motion: reduce)` dan `[data-reduced-motion="true"]`.
   - **ACC Pilihan A Hammad (WCAG 1.4.11):** mengubah warna ikon `.eh-disc-done` dari `#FFFFFF` (`2.09:1`) menjadi `#24243A` (`>=7:1`) dengan latar `#3CCB82` tetap sesuai desain terkunci.
2. **Keyboard, fokus & pembaca layar (`ActivityPlayer.tsx`, `JourneyMapClient.tsx`, `LandingHeader.tsx`, `ClassChat.tsx`):**
   - `MatchingBoard`: klik ulang batal pilih kiri, `Escape` batal pilih, `role="status" aria-live="polite"`.
   - `JourneyMapClient`: `aria-controls="node-card-<id>"`, `role="region"`, `Escape` tutup kartu + kembali fokus ke tombol node.
   - `LandingHeader`: `Escape` menutup menu mobile dan mengembalikan fokus ke tombol hamburger.
   - `ClassChat`: live region `role="status" aria-live="polite"` ter-mount permanen untuk mengumumkan `"Pesan baru"`.
3. **Verifikasi:** `typecheck` (`0`), `lint` (`0`), `npm test` (`73/73`), `build` (`28/28`), plus bukti `10/10` live headless Chrome rute publik dan inspeksi bundle CSS produksi.

---

## Latihan ujian versi EduHub (`🟠 MENUNGGU CEK HAMMAD`)

- **Tanggal:** 2026-12-24, atas permintaan Hammad
- **Mengerjakan:** satu soal per layar, lembar nomor soal, tanda soal, dialog kumpulkan dan keluar, serta tombol lanjutkan di halaman pilih ujian.
- **Hasil:** nilai, saran, pembahasan yang bisa disaring dan dibuka semua, bagikan nilai, dan cetak.
- **Dibuang:** `components/result/**`, `components/ui/**`, `public/images/**`, dan gaya UjianKu lama di `app/globals.css`.
- **Verifikasi:** typecheck, lint, `npm test` (73/73), build, dan alur ujian di 1280, 390, dan 360 px termasuk gagal kirim dan waktu habis. API pembuat soal dan penilaian ditiru saat dites.

---

## Loading di panel utama dan tata letak gulir (`🟠 MENUNGGU CEK HAMMAD`)

- **Tanggal:** 2026-12-24, atas permintaan Hammad
- **Mengerjakan:** satu kerangka untuk semua halaman murid, bentuk memuat per halaman, dan bagian yang diam atau digulir.
- **Dibuang:** `app/loading.tsx`, `components/exam/ExamShell.tsx`, dan `AppShell` di halaman pengaturan.
- **Verifikasi:** typecheck, lint, `npm test` (73/73), build produksi, pindah halaman dengan jaringan diperlambat (menu sampingnya elemen yang sama), 77 cek API, 36 cek chat, dan alur ujian di 1280, 390, dan 360 px.

---

## Tampilan HP ala aplikasi (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-28, atas permintaan Hammad
- **Mengerjakan:** bilah judul, tab bawah murid dan guru, lembar bawah, tombol aksi menempel, kartu progres murid, dan pintasan Latihan ujian di beranda.
- **Memperbaiki:** isi bar progres yang terpotong karena nama gaya `eh-fill` dipakai dua kali. Tinggi panel sekarang bernama `eh-panel`.
- **Verifikasi:** typecheck, lint, `npm test` (73/73), build produksi, 77 cek API, 36 cek chat, alur ujian, dan semua layar di 320, 360, 390, dan 430 px tanpa geser ke samping.

---

## Tugas `Z6` — Tes Otomatis untuk Backend Redesign (`✅ DISETUJUI HAMMAD`)

- **Pemilik:** Ziyad (PR #9 merge `c4ac830` — 2026-12-29) + Handoff Hammad (`package.json`, `package-lock.json`, `tests/helpers/register.mjs`, hapus `tests/helpers/boot.mjs`)
- **Cakupan:** `T03`, `T05`, `T08`–`T21`, `T25`, `T27`, `T28`, `Q10`, moderasi chat kelas (kontak/link, mute, tutup chat, laporan guru `moderation: null`), peringkat & opt-out, isolasi riwayat ujian klasik, dan 5 uji mutasi otorisasi.
- **File utama:** `tests/z6-db-integration.test.ts` (PGlite in-memory menerapkan migrasi `lib/db/migrations/*.sql`, tanpa akses DB bersama, guard `fetch` = `0` panggilan Gemini), `tests/z6-authz.test.ts`, `tests/z6-classroom-chat.test.ts`, `tests/z6-pipeline.test.ts`, `tests/helpers/neon-pglite.mjs`, `tests/helpers/register.mjs`, `tests/helpers/sql-eval.ts`, dan perbaikan `import type` di `lib/constants.ts`.
- **Handoff Hammad:** memasang `@electric-sql/pglite@0.6.4` di `devDependencies`, memperbaiki 1 baris `nextResolve` di `tests/helpers/register.mjs` agar aman di Node 24 termasuk symlink/worktree, menghapus file mati `tests/helpers/boot.mjs`, serta membuka kunci `Z7` (`🟡 SIAP DIKERJAKAN`).
- **Verifikasi (`main`):** `npm run typecheck`, `npm run lint`, `npm test` (`101/101`), dan `npm run build` lulus penuh.

---

## Tugas `Z7` — Uji AI Asli dengan 10 Materi (`✅ DISETUJUI HAMMAD`)

- **Pemilik:** Ziyad (prep runner, 10 materi, telemetri token di PR #10 `301b775`) + Hammad (eksekusi live `gemini-3.5-flash-lite`, audit manual, perbaikan `adv-2`, & uji ulang — 2026-12-29)
- **Laporan lengkap:** [docs/Z7_AI_EVAL_REPORT.md](Z7_AI_EVAL_REPORT.md)
- **Hasil utama:** 10 materi wajib (`M01`–`M10`: SD 4–SMA 11, materi kosong `SOURCE_TOO_THIN`, kontradiksi, prompt injection `</sumber>` 100% kebal) + 1 materi Inggris (`EN01`) diuji live (total `250.121` token dari plafon `600.000`).
- **Perbaikan kode (`adv-2`):**
  - `lib/ai/adventure-prompts.ts`, `lib/adventure/schema.ts`, `lib/ai/adventure-pipeline.ts`: properti `practiceMatching` wajib di `responseSchema` (meningkatkan kelolosan soal `matching` dari `0/40` menjadi `6/6` pada uji ulang `M02` & `EN01`), aturan kontradiksi & grounding ketat (menghapus istilah luar sumber di `M09`), pelarangan pengecoh ganda (`M04`) & awalan `True or False:` (`EN01`), perluasan `answerMatches` bilingual/fleksibel, dan fallback `topic.sourceRefs` saat segmen out-of-range.
  - `tests/z7-live-runner.ts` & `tests/z7-materials.ts`: throttle RPM (`--delay-ms`, backoff `429`/`503`) dan dukungan materi Inggris (`--include-en`, `EN01`).
  - `tests/z7-eval.test.ts`: tambahan unit test `answerMatches` bilingual/matching dan regresi `buildTopicContent` (`practiceMatching` + fallback `sourceRefs`).
- **Membuka kunci:** `Z8` (Ziyad) dan `D8` (Dzaki) -> `🟡 SIAP DIKERJAKAN`.

---

## Tugas `D8` — Screenshot & Bahan Demo (`✅ DISETUJUI HAMMAD`)

- **Pemilik:** Dzaki (PR #12 merge `feed8c4` — 2026-12-29)
- **File berubah:** `24` file `docs/demo/*.webp` (`1,23 MB` total, `12` layar × laptop `1440×900` & HP `390×844` tampilan terbaru) + bagian *Preview Tampilan & Alur Demo* di `README.md` (`+25` baris atas izin Hammad).
- **Verifikasi:** seluruh `24/24` tautan gambar di `README.md` valid (`0` hilang, `0` yatim), `0` kebocoran password/data pribadi, cek visual sampel bebas skeleton/loading dan menampilkan denominator nyata guru & Misi Pemulihan.
- **Catatan opsional untuk `H5`:** menyetel `grade: 8` pada akun seed Nara dan menambahkan contoh pesan chat demo bila diperlukan saat gladi bersih.
- **Status jalur frontend:** seluruh tugas Dzaki (`D1`–`D8`) selesai; `H5` kini hanya menunggu **`Z8`**.

---

## Coba tanpa akun, energi, dan dashboard superadmin satu layar (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-29, atas permintaan Hammad
- **Coba tanpa akun:** `lib/guest/**`, `withLearner()` di `lib/api-route.ts`, `POST /api/guest/claim`, `DELETE /api/guest`, dan `proxy.ts`. Rute yang terbuka untuk tamu dicatat di `tests/guest.test.ts`; menambah rute harus lewat daftar itu.
- **Energi:** `lib/energy.ts`, `GET /api/me/energy`, `components/eduhub/Energy.tsx`. Pengaturannya `EDUHUB_GEN_MAX_PER_USER_DAY`, `EDUHUB_GEN_MAX_PER_GUEST_DAY`, `EDUHUB_GEN_MAX_GUEST_DAY`, dan `EDUHUB_GEN_MAX_GLOBAL_DAY`.
- **Superadmin:** menu samping, ringkasan satu layar, perbandingan dengan rentang sebelumnya, murid aktif per hari, dan jumlah tamu.
- **Memperbaiki:** setelah login atau memilih kelas, halaman dimuat penuh karena router Next.js masih memakai pengalihan lama.
- **Tidak ada migrasi database.** Tes Ziyad yang ikut disesuaikan: `tests/h2-security.test.ts` (kuota tamu).
- **Untuk `Z8`:** pembersihan tamu kedaluwarsa (`deleteExpiredGuests()`) sekarang berjalan sesekali saat ada tamu baru; pindahkan ke penjadwal kalau sudah ada.
- **Verifikasi:** typecheck, lint, `npm test` (118/118), build produksi, 77 cek API, 36 cek chat, alur tamu sampai progres tersimpan di laptop dan HP, dan dashboard di 320 sampai 1920 px.

---

## Tugas `Z8` — Masa Simpan Chat, Penjadwal & Uji Beban (`✅ DISETUJUI HAMMAD`)

- **Pemilik:** Ziyad / dilanjutkan Dzaki (PR #13 `074df8c` — 2026-12-29) + Resolusi merge `fail()` energi & integrasi `deleteExpiredGuests()` oleh Hammad
- **File berubah:** `lib/classroom/chat.ts` (`purgeExpiredMessages`, retensi 90 hari batch & idempoten, tahan laporan aktif/campuran), `lib/jobs/runner.ts` (guard `!locked` di `persistAdventure`, `advanceJobDetailed` tidak memutus batch saat backoff, tetap memanggil `fail()` untuk refund energi), `app/api/internal/jobs/run/route.ts` (jalankan `purgeExpiredMessages()` & `deleteExpiredGuests()` di luar saklar `EDUHUB_GENERATION_ENABLED`), `types/eduhub.ts` (`ChatRetentionSummaryDTO` & field opsional `JobRunnerBatchSummaryDTO`), `tests/z8-hardening.test.ts`, dan `tests/z8-chat-load.ts`.
- **Hasil uji beban (simulasi lokal PGlite, 50 kelas × 60 pesan, 3 ronde):** 5–50 poller paralel (`p95` `131–658 ms` lokal, `83–84 poll/dtk`). Rekomendasi produksi P1: backoff adaptif polling chat `5s -> 15s -> 30s` + gabungkan query `roomState` ke helper keanggotaan (hemat ~75–87,5% query DB saat idle).
- **Status jalur tim:** seluruh tugas Ziyad (`Z1`–`Z8`) dan Dzaki (`D1`–`D8`) selesai; membuka **`H5`** (`🟡 SIAP DIKERJAKAN`).

## Masukan tim: Prioritas 1, bug dan momen kritis (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-29
- **Layar tunggu:** kemajuan dalam persen dihitung dari tahap dan pos yang benar-benar selesai di server. Judul pos tampil begitu kerangkanya jadi (`topics` di `GenerationJobStatusDTO`). Ada tebak cepat selama menunggu; tidak dinilai dan tidak memberi XP.
- **Topik siap pakai:** `lib/adventure/ready-topics.ts` berisi "Ekosistem dan Rantai Makanan" (kelas 5-10) dan "Pecahan dalam Sehari-hari" (kelas 4-7). Tidak memanggil AI dan tidak memakai energi. Soal dan kuncinya hanya ada di server; browser cuma menerima kartunya.
- **Petualangan siap:** dua kolom di laptop, jadi tombolnya terlihat tanpa menggulir.
- **Hasil aktivitas:** judul, angka, dan tombol langsung digambar. Halaman selalu mulai dari atas.
- **Landing:** kabut tipis di belakang kepala halaman. `scroll-margin` sudah benar sebelumnya, jadi tidak diubah.
- **Galat masuk:** memakai `AlertBanner`. Akun Google dan akun kata sandi **tidak** digabung otomatis, karena email pada pendaftaran kata sandi belum diverifikasi. Kalau digabung, orang yang mendaftar duluan memakai email orang lain bisa ikut masuk ke akun itu.
- **Verifikasi:** typecheck dan lint bersih, 126 tes lulus, build produksi sukses, dan alurnya dijalankan di browser ukuran laptop (1366x657) dan HP (390x844). AI asli tidak dipanggil dalam pengujian ini.

## Kecepatan soal, peta, dan pembuatan petualangan (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-29
- **Akar masalah:** fungsi Vercel berjalan di `iad1` (Washington DC), sedangkan database ada di `ap-southeast-1` (Singapura). Satu "Periksa" butuh belasan perjalanan berurutan.
- **Lokasi server:** `vercel.json` memindahkan fungsi ke `sin1`. Baru berlaku setelah deploy. Kalau database suatu saat dipindah, wilayah ini harus ikut diganti.
- **Periksa jawaban:** dibaca bersamaan, lalu disimpan dengan satu pernyataan yang mengunci sesi. Jawaban pertama tetap terkunci.
- **Buka aktivitas:** `POST /learning-contexts/:id/sessions` langsung mengembalikan isi sesinya, jadi browser cukup sekali meminta.
- **Peta:** pemeriksaan akses dan isi peta dibaca bersamaan; penolakan akses tetap didahulukan.
- **Pembuatan petualangan:** semua pos ditulis bersamaan, dan pos yang jadi langsung dicatat. Pemeriksaan jawaban dibagi dua dan berjalan bersamaan. Pos yang gagal dicoba lagi tanpa mengulang yang sudah jadi.

| Median di server lokal | Sebelum, jarak 230 ms | Sesudah, jarak 230 ms | Sesudah, satu wilayah (3 ms) |
|---|---|---|---|
| Buka peta | 1.654 ms | 502 ms | 35 ms |
| Buka latihan | 3.542 ms | 2.595 ms | 74 ms |
| Periksa | 2.817 ms | 1.194 ms | 43 ms |
| Selesai | 6.440 ms | 6.458 ms | 148 ms |

Jaraknya ditiru di proxy database lokal, belum diukur di produksi. Gemini asli tidak dipanggil dalam pengujian ini.

## Layar hasil aktivitas dirombak (`✅ DISETUJUI HAMMAD`)

- **Tanggal:** 2026-12-29
- Dua kolom di laptop: rubah di atas pulau dengan bintang melengkung di kiri; judul, angka, dan tombol di kanan. Semua tombol terlihat tanpa menggulir pada 1366x657 sampai 1588x790.
- Tombol utama cuma satu yang kuning. Tawaran misi berikutnya jadi baris ungu dengan tombol kecil.
- Setelah misi pemulihan, judulnya "Misi beres!" dan ajakannya mengikuti hasil. Sebelumnya tetap tertulis "masih sering keliru" walau jawabannya tepat.

---

## Gaya buku kertas, tahap 1: landing dan kerangka menu

- **Tanggal:** 2026-12-30
- **Diminta oleh:** Hammad (Leader). Desainnya disetujui di Claude Design.
- **Status:** `✅ DISETUJUI HAMMAD` (2026-12-30).

### Perubahan
1. **Landing baru** (`components/home/**`): buku pop-up three.js yang digerakkan gulir, sepuluh bagian penjelasan, dan kaki halaman. Isi pelajaran dan jumlah bab dihitung dari `data/kurikulum.json` lewat `lib/landing-subjects.ts`.
2. **Versi ringan:** HP mengunduh gambar separuh ukuran. Perangkat dengan memori 2 GB ke bawah, mode hemat data, atau tanpa WebGL mendapat gambar diam.
3. **Komponen kertas** (`components/kertas/**`, `public/kertas/**`) dan menu pembatas buku (`BookMenu.tsx`, `marks.ts`).
4. **Beranda, pilih kelas, masuk, dan daftar** memakai gaya baru. Datanya tetap dari API yang sama.
5. **Tombol, isian, pilihan, dan dialog bersama** (`.eh-*`) ikut gaya baru, jadi layar lama ikut berubah.
6. **Dependensi baru:** `three@0.160.1`.
7. `components/home/Parallax.tsx` tidak dipakai lagi dan dihapus.

### Verifikasi
- `npm run typecheck`, `npm run lint`, dan `npm run build` lolos. `npm test`: 126 lolos, 0 gagal.
- Dicek di Chromium pada 1440 px, 1180 px, dan 390 px: tidak ada gulir ke samping dan tidak ada galat di konsol.

### Keterbatasan
- Belum dites di HP asli.
- Misi harian dan kartu "medali berikutnya" ada di desain, tapi belum ada datanya di backend, jadi belum ditampilkan.
- Tulisan kecil di halaman kertas buku masih bahasa Indonesia di versi Inggris.

## Gaya buku kertas, tahap 2: semua halaman lain

- **Tanggal:** 2026-12-30
- **Diminta oleh:** Hammad (Leader)
- **Status:** `✅ DISETUJUI HAMMAD` (2026-12-30).

### Perubahan
1. **Belajar:** pustaka, pilih bab, peta, latihan, misi beres, bikin petualangan, dan layar tunggu.
2. **Ujian:** pilih ujian, mengerjakan, hasil, dan pembahasan.
3. **Sosial dan akun:** peringkat, kelas, chat, profil, riwayat, pengaturan, dan versi tamu.
4. **Guru dan pengelola:** studio guru, kelas guru, tinjau draf, dan superadmin.
5. **Lainnya:** privasi, syarat, halaman galat, serta semua bentuk "lagi dimuat".
6. Riwayat dan pengaturan sekarang punya alamat sendiri (`/settings?tab=ujian`, `/settings?tab=pengaturan`), jadi tombol kembali di browser jalan.
7. **Perbaikan:** `kertas.css` diimpor dari `globals.css`. Sebelumnya jarak dan warna tombol rusak di `npm run dev`.
8. Tidak ada perubahan API, skema database, atau penilaian.
9. `ListRow.tsx`, `Reveal.tsx`, dan `FoxIdle.tsx` di `components/eduhub/` tidak dipakai lagi dan sudah dihapus.

### Verifikasi
- `npm run typecheck`, `npm run lint`, `npm run build`, dan `npm audit --omit=dev` lolos. `npm test`: 126 lolos, 0 gagal.
- Dicek di Chromium pada 1440, 1024, 390, dan 360 px: tidak ada gulir ke samping.

### Keterbatasan
- Belum dites di HP asli.
- Pembuatan soal dan petualangan oleh AI tidak dijalankan. Layar tunggu, ujian, dan hasil ujian dicek dengan data contoh.

---

## README, meta, dan aksesibilitas untuk pengumpulan lomba

- **Tanggal:** 2026-12-30
- **Diminta oleh:** Hammad (Leader)
- **Status:** `✅ DISETUJUI HAMMAD` (2026-12-30).
- **README** ditulis ulang untuk juri. Aturan kerja tim tetap di `docs/TEAM_WORKFLOW.md` dan `docs/TASK_BOARD.md`.
- **Gambar** di `docs/demo` diganti dengan tampilan buku pop-up, memakai data contoh.
- **Meta:** gambar pratinjau link baru per bahasa (`public/og-id.jpg`, `public/og-en.jpg`) dan warna tema ungu.
- **Aksesibilitas:** label tombol bahasa dan pil XP, serta susunan ringkasan di profil dan superadmin. Tampilannya tidak berubah.
- **Verifikasi:** typecheck, lint, build, dan 126 tes lulus. 21 halaman dibuka di Chromium 159, Firefox 155, dan WebKit 26.6 pada 1440 dan 390 px tanpa gulir ke samping. axe-core (WCAG 2.1 A dan AA): 42 layar, 0 pelanggaran.
- **Belum dites:** HP fisik.
