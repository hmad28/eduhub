# EduHub — Pembagian Tugas Tim, Kepemilikan File & Alur Kerja Anti-Slop

Dokumen ini menjadi satu-satunya acuan cara kerja tim beranggotakan 3 orang agar seluruh anggota bisa bekerja paralel tanpa konflik merge, tanpa melanggar batas file, dan bebas dari *AI slop*.

---

## 1. Struktur Tim & Peran

| Anggota | Peran | Tanggung Jawab Inti |
|---|---|---|
| **Hammad** | **Team Leader & Arsitek Perangkat Lunak** | Arsitektur sistem, kontrak TypeScript bersama, skema Drizzle & migrasi aditif, NextAuth + otorisasi berbasis DB (`user_capabilities`), header keamanan & patch CVE, kompatibilitas UjianKu klasik, review PR & integrasi branch `main`, deployment, serta strategi demo IDN Fest. |
| **Ziyad** | **Engineer Fitur, Backend, AI & Penilaian** | Pipeline Dynamic AI Adventure, durable job runner di Postgres, validasi skema Zod & verifikasi kunci buta, mesin bukti topik & misi pemulihan adaptif, penilaian mini-game & buku besar XP/streak, adapter Tantangan Akhir UjianKu, API Kelas & Guru, tes otomatis unit/integrasi, dan skrip seed demo. |
| **Dzaki** | **Engineer Frontend, UI/UX, Design System & Motion** | Token desain & tipografi EduHub, ilustrasi SVG original maskot penjelajah (**Pip**) & dunia **Cyber City**, Landing Page, Beranda Siswa, UI Peta Perjalanan Interaktif, UI Player Aktivitas bergaya game (Pelajaran, PG, Benar/Salah, Menjodohkan aksesibel), UI Hasil & Misi Pemulihan, Teacher Studio & Dashboard Kelas yang tenang, responsivitas mobile, aksesibilitas keyboard & reduced motion. |

---

## 2. Alur Kolaborasi Paralel

```mermaid
flowchart LR
  H["Hammad (Leader / Arsitek)"] --> C["Kontrak Bersama, Skema DB, Otorisasi"]
  C --> Z["Ziyad (Fitur / Backend / AI)"]
  C --> D["Dzaki (UI/UX / Frontend / Motion)"]

  Z --> ZOut["Rute API, Pipeline AI, Penilaian, Adaptasi, Hooks, Tes"]
  D --> DOut["Token Desain, SVG Original, UI Peta & Player, Teacher Studio"]

  ZOut --> PRZ["PR feat/ziyad-*"]
  DOut --> PRD["PR feat/dzaki-*"]

  PRZ --> Gate["Review Hammad + Gerbang Anti-Slop + CI"]
  PRD --> Gate
  Gate --> Main["Branch main"]
```

---

## 3. Matriks Kepemilikan File & Folder Ketat

Setiap anggota tim (dan setiap AI coding agent yang dipakai) WAJIB mematuhi batas hak tulis berikut.

| Area / Path | Pemilik (Hak Tulis) | Anggota Lain | Aturan Lintas Batas |
|---|---|---|---|
| `lib/db/**`, `drizzle.config.ts` | **Hammad** | Hanya baca (*Read-only*) | Ziyad/Dzaki mengusulkan kebutuhan skema lewat catatan PR atau `docs/15_DECISIONS_OPEN_QUESTIONS.md`; Hammad menulis/menyetujui migrasi aditif. |
| `lib/auth.ts`, `lib/authz/**`, `proxy.ts`, `lib/rate-limit.ts` | **Hammad** | Hanya baca | Keamanan dan isolasi data antar kelas/pengguna terpusat di bawah kontrol Leader. |
| `next.config.ts`, `package.json`, `package-lock.json`, `eslint.config.mjs`, `.env.example` | **Hammad** | Hanya baca | Penambahan dependensi (`zod`, dll.) dan header keamanan wajib persetujuan Leader. |
| `types/**` (kontrak bersama API/DTO/domain) | **Hammad** (bersama Ziyad & Dzaki) | Ajukan lewat PR | Perubahan kontrak disepakati dulu sebelum backend dan frontend menggunakannya. |
| `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/**` | **Hammad** | Tambah catatan progres lewat PR | Dokumentasi selalu disinkronkan tiap kali rute, skema, API, atau keputusan berubah. |
| Rute UjianKu klasik (`app/exam/**`, `app/dashboard/**`, `components/exam/**`, `components/result/**`, `lib/exam/bank.ts`, `lib/exam/select.ts`, `lib/exam/store.ts`) | **Hammad** (penjaga stabilitas) | Jangan dirusak | Pertahankan fitur latihan klasik; Ziyad menyambungkannya lewat adapter (`lib/assessment/`). |
| `lib/ai/**`, `lib/adventure/**`, `lib/assessment/**`, `lib/classroom/**`, `lib/progression/**`, `lib/jobs/**`, `lib/exam/material.ts` | **Ziyad** | Hanya baca | Seluruh prompt AI, validator Zod, penilaian, buku besar XP, streak, dan logika adaptasi tinggal di sini. |
| `app/api/adventures/**`, `app/api/generations/**`, `app/api/learning-contexts/**`, `app/api/activities/**`, `app/api/classes/**`, `app/api/issues/**`, `app/api/me/**`, `app/api/materials/**`, `app/api/internal/jobs/**` | **Ziyad** | Hanya baca | Semua mutasi memakai format respons `10_API_CONTRACTS.md`, validasi Zod, guard `lib/authz` milik Hammad, dan transaksi DB (`dbTx`). |
| `hooks/eduhub/**`, `tests/**`, `scripts/seed-eduhub.ts` | **Ziyad** | Dzaki mengonsumsi `hooks/eduhub/**` | Ziyad menyediakan hook/fetcher bertipe kuat agar Dzaki fokus penuh pada UI/UX. |
| `app/globals.css` (token EduHub), `components/eduhub/**`, `public/eduhub/**` | **Dzaki** | Hanya baca | Token original, SVG maskot, seni peta, UI player, kartu, modal, serta state kosong/loading/error. |
| `app/page.tsx`, `app/learn/**`, `app/teacher/**`, `app/settings/**` (presentasi & tata letak) | **Dzaki** | Ziyad membantu loader server bila perlu | Jangan taruh logika bisnis, SQL, atau kunci jawaban di komponen klien. Sambungkan UI ke hook/API bertipe milik Ziyad. |

### Aturan Pelanggaran Batas (Untuk Manusia & AI Agent)

Jika tugas Ziyad butuh penyesuaian UI, atau tugas Dzaki butuh kolom DB / field API baru:
1. **DILARANG mengedit file milik rekan tim secara langsung.**
2. Tulis **Catatan Serah Terima (Interface Handoff Request)** singkat berisi: nama pemilik file, path file, kontrak/field persis yang dibutuhkan, dan alasannya.
3. Biarkan pemilik file tersebut (atau Hammad saat integrasi) yang melakukan perubahan di branch miliknya.

---

## 4. Daftar Skill Wajib & Standar Anti-Slop

Setiap anggota tim dan setiap AI agent di EduHub WAJIB mengikuti standar dari 7 repositori ini:

| Repositori | Pengguna Utama | Yang Ditegakkan |
|---|---|---|
| [sukirman1901/frontend-expert](https://github.com/sukirman1901/frontend-expert) | **Dzaki**, Hammad | Arsitektur frontend bersih, komposisi komponen rapi, tata letak responsif, performa optimal. |
| [heydamir/unslop](https://github.com/heydamir/unslop) | **Semua (3 orang)** | Menghapus boilerplate AI generik, pengisi template klise, kode mati, abstraksi berlebihan, dan copy asal jadi. |
| [miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) | **Dzaki** (Delivery Gate), Hammad | Standar Craftsmanship (`C-1`–`C-5`), Hard Gates (`R-02`, `R-03`, `R-17`, `R-18`, `R-23`–`R-28`, `R-32`–`R-40`), Purpose-Gate (alasan tertulis 1 baris per pilihan visual), dan Three Dials (`ENERGY`, `RHYTHM`, `MOTION`). |
| [anthropics/skills](https://github.com/anthropics/skills) | **Semua (3 orang)** | Eksekusi alur kerja terstruktur, kualitas dokumen/artifak tinggi, dan verifikasi eksplisit. |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | **Dzaki** | Hierarki visual tajam, tipografi terukur, interaksi mikro taktil, alur UX aksesibel. |
| [obra/superpowers](https://github.com/obra/superpowers) | **Ziyad**, **Hammad**, Dzaki | Perencanaan berbasis spesifikasi, TDD, debugging sistematis, slice vertikal kecil, dan verifikasi berbasis bukti sebelum mengklaim selesai. |
| [mattpocock/skills](https://github.com/mattpocock/skills) | **Ziyad**, **Hammad**, Dzaki | TypeScript ketat, discriminated union bersih, validasi batas data, tanpa kebocoran `any`, dan pengujian tajam. |

---

## 5. Standar Kualitas Anti-Slop (Tidak Bisa Ditawar)

### 5.1 Anti-Slop Frontend & UI (Dzaki + Review Hammad)

Tampilan EduHub harus terasa **dirancang oleh desainer produk asli**, bukan template AI generik:

- **Pengaturan Three Dials (`anti-slop` Bagian 3):**
  - **Petualangan Siswa & Landing:** `ENERGY 2–3` (penjelajah yang ceria, tombol taktil, selebrasi pencapaian) / `RHYTHM 2` (komposisi antar bagian bervariasi, bukan grid kartu kembar terus-menerus) / `MOTION 2` (transisi bermakna 150–350ms, satu selebrasi singkat saat selesai, dukungan penuh `prefers-reduced-motion`).
  - **Teacher Studio & Dashboard Kelas:** `ENERGY 1` (tenang, mudah dipindai, efisien — nol XP gamifikasi untuk guru) / `RHYTHM 1–2` / `MOTION 1` (transisi hover/fokus halus saja).
- **Hard Gates (PR Langsung Ditolak Jika Melanggar):**
  1. **Nol kontrol mati:** Setiap tombol, tab, filter, tautan, dan modal wajib berfungsi nyata atau dihapus.
  2. **Nol data rekayasa & buzzword:** Dilarang menampilkan angka palsu (`"< 5s Generate AI"`, `"10K+ siswa"`), testimoni fiktif, kalimat klise (`"AI Powered / Revolusioner / Generasi Terbaru / Seamless"`), atau tanda pisah panjang (`—`) berlebihan sebagai gaya copy AI.
  3. **Identitas original:** Hanya pakai SVG original maskot **Pip** dan dunia **Cyber City**. Dilarang menyalin layout/aset Duolingo, bento-grid SaaS generik, gradasi ungu-pink neon berlebihan, atau tumpukan klise glassmorphism + dot-grid + orb cahaya.
  4. **Semua state UI wajib ada:** Setiap layar data harus memiliki state **Loading**, **Empty (Kosong)**, dan **Error/Coba Lagi**.
  5. **Aksesibilitas sejak awal:** Kontras WCAG AA (`4.5:1` teks normal, `3:1` teks besar/kontrol), target sentuh mobile `>= 44px`, indikator fokus keyboard terlihat jelas, tombol `Escape` menutup modal, aktivitas Menjodohkan mendukung klik-pasangkan & keyboard (bukan drag-only), umpan balik `aria-live`, hormati `prefers-reduced-motion`, nol scroll horizontal pada `360px`–`1440px`, dan pinch-zoom aktif.
  6. **Alasan desain 1 baris:** Di deskripsi PR, Dzaki menuliskan alasan 1 baris untuk pilihan warna, tata letak, animasi, dan ilustrasi utama.

### 5.2 Anti-Slop Backend, AI & Fitur (Ziyad + Review Hammad)

- **Batas TypeScript & Zod Ketat:** Validasi setiap input API dan setiap respons JSON Gemini dengan skema ketat yang menolak field tidak dikenal. Dilarang memakai `as any` untuk meloloskan payload mentah.
- **Nol Async Palsu & Kegagalan Diam-Diam:** Dilarang menjalankan promise *fire-and-forget* di route serverless. Dilarang menerbitkan item AI belum terverifikasi atau memotong teks unggahan >40rb karakter secara diam-diam.
- **Otoritas Server & Isolasi Data:** Hitung nilai, XP, streak, bukti topik, dan otorisasi sepenuhnya di server dalam transaksi DB (`dbTx`). Jangan pernah membocorkan kunci jawaban atau draft guru ke DTO siswa, HTML, atau log.
- **Kode Bersih Tanpa Sampah:** Dilarang menulis komentar narasi AI yang tidak perlu (`// validasi input`, `// kembalikan respons`), dilarang menduplikasi mesin ujian saat adapter cukup, dan hapus helper tidak terpakai.
- **Bukti Nyata di Atas Klaim:** Setiap PR fitur wajib membawa tes unit/integrasi otomatis untuk skenario normal, input cacat, konkurensi/idempotensi, dan penolakan akses lintas pengguna.

### 5.3 Gerbang Leader & Integrasi (Hammad)

- Merge ke `main` HANYA bila: `npx tsc --noEmit`, `npm run lint`, `npm test`, dan `npm run build` seluruhnya lulus bersih, tidak ada pelanggaran batas kepemilikan file, dan klik-uji manual membuktikan seluruh elemen interaktif baru berjalan.
- Jaga `docs/IMPLEMENTATION_PROGRESS.md` dan `docs/15_DECISIONS_OPEN_QUESTIONS.md` selalu mutakhir di setiap slice.

---

## 6. Rincian Tugas Per Slice (Peta Jalan P0)

| Slice | Gate | Hammad (Leader / Arsitek) | Ziyad (Fitur / Backend / AI) | Dzaki (UI/UX / Frontend / Motion) |
|---|---|---|---|---|
| **Slice 0: Persiapan & Baseline Keamanan** | G0 | Gabungkan codebase UjianKu ke repo; patch CVE kritis/tinggi (`next`, `next-auth`, `drizzle-orm`); tambah `zod`; pasang header keamanan di `next.config.ts`; perbaiki `eslint.config.mjs` & `manifest.json`; tambah klien Neon `Pool` transaksional (`dbTx`); definisikan DTO bersama di `types/`. | Perbaiki bug regex `\s` XML di `lib/exam/material.ts`, batas dekompresi nyata, pembersihan karakter kontrol, ekstraksi bersegmen (`segments`), dan pemberitahuan pemotongan teks; buat endpoint `GET/DELETE /api/materials`. | Perbaiki kunci zoom viewport di `app/layout.tsx` (`userScalable`); migrasikan font bersih (tanpa `@import` pemblokir render); audit & pasang token CSS semantik EduHub + aturan `prefers-reduced-motion` di `app/globals.css`. |
| **Slice 1: Fondasi & Dunia Demo** | G0→G1 | Tulis migrasi aditif `0006`–`0008`; bangun guard berbasis DB di `lib/authz/` (`user_capabilities` & keanggotaan kelas); perbarui rute `proxy.ts` + rate limit login per IP; verifikasi regresi `/exam/*` & `/dashboard`. | Bangun `GET/PATCH /api/me/preferences`, `GET /api/me/rewards`, dan skrip seed demo lokal idempoten (`scripts/seed-eduhub.ts` sesuai `14_CONTENT_DEMO.md`: Guru Rina, Nara, Bima, Outsider, Cyber City). | Buat SVG original maskot **Pip** (5 ekspresi) & seni peta **Cyber City** di `public/eduhub/`; buat primitif `components/eduhub/` (`AdventureButton`, `WorldCard`, `ProgressBar`, `RewardPill`, `Empty/Error`); bangun Landing (`/`), Shell Siswa (`/learn`), dan `/settings`. |
| **Slice 2: Generate Petualangan AI & Peta** | G1 | Review skema/indeks job, flag kuota env (`EDUHUB_GENERATION_ENABLED`), dan keamanan `POST /api/internal/jobs/run` (`JOB_RUNNER_SECRET`). | Bangun state machine `generation_jobs` persisten (lease/retry/cancel/stage runner), pipeline petualangan terstruktur Gemini (DAG topik → pelajaran → latihan/tantangan/cadangan → Zod + verifikasi buta + `sourceRefs`), API edit/aktivasi draft, hook bertipe (`hooks/eduhub/`), serta tes CI dengan adapter Gemini palsu (`T04`–`T08`). | Bangun alur Buat Petualangan (`/learn/new`), layar Status Generate tahap nyata (`/learn/generations/[id]`), layar Pratinjau Draft, dan Peta Dunia Interaktif (`/learn/adventures/[id]`: jalur SVG + tombol HTML asli + daftar alternatif aksesibel). |
| **Slice 3: Player, Adaptasi & Tantangan Akhir** | G2 | Review kunci transaksi submit, audit nol kebocoran kunci di DTO, dan kompatibilitas Tantangan Akhir dengan `lib/exam/` klasik. | Bangun `POST /api/learning-contexts/:id/sessions`, `POST /api/activities/:id/submit` transaksional (skor PG/Benar-Salah/Menjodohkan, `node_progress`, `topic_evidence`, `xp_ledger` unik, `learning_days` sesuai zona waktu lokal), mesin pemulihan deterministik (`POST .../recovery`), adapter Tantangan Akhir UjianKu (perbaikan bobot 100% PG saat 0 essay + hidrasi server + rekonsiliasi), tes (`T01`–`T03`, `T09`–`T14`). | Bangun `PlayerShell` fokus tanpa distraksi (`/learn/adventures/[id]/play/[nodeId]`) untuk Pelajaran, PG, Benar/Salah, dan `MatchingBoard` klik/keyboard; bangun `FeedbackPanel` (`aria-live`), `CompletionPanel` (selebrasi patuh reduced motion), shell bertema Tantangan Akhir, dan UI Hasil + Misi Pemulihan (`/learn/adventures/[id]/results`). |
| **Slice 4: Teacher Studio Ringan** | G3 | Audit matriks isolasi tenant (tukar ID orang luar, anggota dicabut, guru diblokir dari latihan pribadi siswa), hashing & rate limit kode undangan, serta kebijakan hapus/arsip. | Bangun API Kelas (`POST/GET /api/classes`, rotasi/gabung kode undangan ter-hash, `POST .../publications` dengan kunci revisi `expectedRevision`, `POST .../start`, `GET .../progress` dengan denominator nyata, cabut anggota, arsip publikasi, `POST /api/issues`, `DELETE /api/adventures/:id`), tes (`T15`–`T21`, `T25`, `T28`). | Bangun Teacher Studio yang tenang (`/teacher`), UX Buat Kelas & Kode Undangan, Gabung Kelas Siswa (`/learn/classes`), Editor & Peninjau Draft tampilan belah (`/teacher/adventures/[id]/review` 2 kolom desktop & tab mobile), serta Dashboard Progres Kelas (`/teacher/classes/[id]`). |
| **Slice 5: Poles, Aksesibilitas, QA & Demo** | G4 | Jalankan gerbang rilis penuh (`tsc`, `lint`, `test`, `build`), verifikasi matriks keamanan & `npm audit`, jalankan smoke test Gemini live beranggaran, selesaikan `IMPLEMENTATION_PROGRESS.md`, `15_DECISIONS_OPEN_QUESTIONS.md`, dan panduan demo IDN Fest. | Perkuat edge case, uji konkurensi, evaluasi fixture (`10` sumber sintetis termasuk uji prompt-injection), dokumentasikan latensi & pemakaian token terukur. | Jalankan Delivery Gate `anti-slop` di `360/390/768/1024/1440px`, audit kontras, uji navigasi keyboard penuh & screen reader, poles interaksi mikro, ambil screenshot nyata hasil implementasi untuk demo. |

---

## 7. Protokol Branching & Pull Request Git

```mermaid
flowchart TD
  M["main (dilindungi, selalu lolos build)"] --> BH["feat/hammad-slice-0-fondasi"]
  M --> BZ["feat/ziyad-pipeline-petualangan"]
  M --> BD["feat/dzaki-design-system-peta"]

  BH --> Check["Cek Wajib: tsc + lint + test + build"]
  BZ --> Check
  BD --> Check

  Check --> Review["Review Hammad: Batas File + Anti-Slop + Keamanan"]
  Review --> Merge["Squash atau Merge ke main"]
```

### Penamaan Branch
- Hammad: `feat/hammad-<topik>`, `fix/hammad-<topik>`, `chore/hammad-<topik>`
- Ziyad: `feat/ziyad-<topik>`, `fix/ziyad-<topik>`
- Dzaki: `feat/dzaki-<topik>`, `fix/dzaki-<topik>`

### Konvensi Commit
Gunakan *Conventional Commits* yang ringkas:
- `feat(adventure): tambah lease claiming untuk generation job`
- `feat(ui): bangun papan menjodohkan aksesibel tanpa drag`
- `fix(material): perbaiki escape regex spasi parser xml docx/pptx`
- `docs(workflow): perbarui progres slice dan keputusan terbuka`

### Checklist PR (Wajib Sebelum Hammad Merge)
- [ ] Hanya menyentuh file milik pembuat PR (atau sudah disetujui eksplisit oleh Hammad).
- [ ] Bebas slop: tidak ada tombol mati, data palsu, copy/gradasi AI klise, atau JSON tanpa validasi.
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test`, dan `npm run build` seluruhnya lulus.
- [ ] State UI baru (loading, kosong, error) serta tampilan mobile `360px` & keyboard sudah diuji (khusus PR UI).
- [ ] Otorisasi, validasi input, dan tes negatif sudah tersedia (khusus PR backend).
