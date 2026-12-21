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
