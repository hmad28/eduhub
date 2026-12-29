# EduHub

> **Setiap pelajaran adalah petualangan baru.**

EduHub mengembangkan **UjianKu** menjadi platform belajar interaktif berbasis petualangan dengan lapisan kelas ringan. Unggah materi belajar (PDF, DOCX, PPTX) atau pilih topik untuk membuat perjalanan belajar terstruktur dan tervalidasi, selesaikan aktivitas singkat dengan penjelasan instan, kerjakan tantangan akhir yang dinilai di server, lalu dapatkan **Misi Pemulihan (Comeback Mission)** sesuai bukti jawaban nyata.

> **Status Saat Ini (29 Desember 2026):** Seluruh tugas Ziyad (`Z1`–`Z8`) dan Dzaki (`D1`–`D8`) sudah selesai & di-ACC di `main` (termasuk redesign terkunci, tampilan HP ala aplikasi, coba tanpa akun + energi, dashboard superadmin 1 layar, uji live Gemini `Z7`, 24 screenshot demo `D8`, serta retensi chat 90 hari, penjadwal & uji beban `Z8`). Tugas terakhir yang terbuka di **[docs/TASK_BOARD.md](docs/TASK_BOARD.md)**: **`H5`** (Hammad — gerbang rilis final & gladi bersih demo IDN Fest).

---

## Mulai dari Mana? (Untuk Hammad, Ziyad & Dzaki)

Tim kita memakai sistem **1 tugas pada 1 waktu dengan Gerbang ACC Hammad** supaya tidak ada yang bingung harus mulai dari mana dan tidak ada kerjaan yang bentrok:

1. **Buka [docs/TASK_BOARD.md](docs/TASK_BOARD.md)** untuk melihat 1 tugasmu yang berstatus `🟡 SIAP DIKERJAKAN`.
2. **Jangan kerjakan tugas yang masih `🔒 TERKUNCI`.** Tunggu tugas sebelumnya di-ACC Hammad (`✅ DISETUJUI HAMMAD`) dan kunci dibuka.
3. **Jika memakai AI Agent:** Agent otomatis menanyakan identitasmu (**Hammad / Ziyad / Dzaki**), membaca `docs/TASK_BOARD.md`, hanya mengerjakan 1 tugas yang sedang terbuka di area file milikmu, lalu berhenti dan menyiapkan laporan setor untuk dicek Hammad.

```mermaid
flowchart LR
  H0["1. Hammad: H0 Fondasi Repo"] --> Open1["Buka Kunci Z1 & D1"]
  Open1 --> Z1["2a. Ziyad: Z1 Parser & API Materi"]
  Open1 --> D1["2b. Dzaki: D1 Token EduHub & Aset Jalur"]
  Z1 --> ACC["3. Wajib Cek & ACC Hammad"]
  D1 --> ACC
  ACC -->|Revisi| Fix["Perbaiki Tugas yang Sama"]
  Fix --> ACC
  ACC -->|ACC + Merge main| Next["4. Buka Tahap Berikutnya (H1 -> Z2 & D2 -> dst.)"]
```

| Anggota | Tugas Aktif Sekarang | Fokus Kerja |
|---|---|---|
| **Hammad (Leader)** | **`H5`** `🟡 SIAP DIKERJAKAN` | Gerbang rilis final: verifikasi akhir (`tsc`, `lint`, `test`, `build`, `npm audit`), smoke live, & gladi bersih demo 3–5 menit IDN Fest. |
| **Ziyad (Fitur / Backend / AI)** | **`Z8`** `✅ DISETUJUI HAMMAD` *(seluruh tugas `Z1`–`Z8` selesai)* | Retensi chat 90 hari tahan laporan aktif, audit penjadwal `/api/internal/jobs/run` (+ `deleteExpiredGuests()`), dan uji beban chat PGlite sudah ACC & merge ke `main` (PR #13). |
| **Dzaki (Tampilan / UI / UX)** | **`D8`** `✅ DISETUJUI HAMMAD` *(seluruh tugas `D1`–`D8` selesai)* | 24 screenshot asli laptop & HP (`docs/demo/*.webp`) dan bagian *Preview Tampilan & Alur Demo* di `README.md` sudah ACC & merge ke `main` (`feed8c4`). |

---

## Mengapa EduHub Dibangun

Catatan statis sering terasa berat untuk dimulai, nilai ujian mentah jarang memberi tahu topik apa yang harus dipelajari ulang, dan menyusun aktivitas kelas yang menarik menyita banyak waktu guru. EduHub menyatukan seluruh alur tersebut dalam satu pipeline yang dapat diverifikasi tanpa berubah menjadi ERP sekolah yang rumit:

| Mode | Cara Masuk | Tinjauan & Keamanan | Visibilitas Data |
|---|---|---|---|
| **Belajar Mandiri (Independent)** | Pilih topik atau unggah materi pribadi (tanpa perlu akun sekolah) | Label konten buatan AI, referensi bagian sumber, pelaporan kesalahan soal | Pribadi milik siswa; tidak pernah dibagikan otomatis ke guru |
| **Mode Kelas (Classroom)** | Gabung kelas guru menggunakan kode undangan yang di-hash | Guru meninjau/mengedit revisi draft persis sebelum terbit permanen | Progres dan denominator nyata tingkat kelas hanya terlihat oleh guru pemilik kelas |

**Batas Produk Utama:**
- Rute Latihan ujian (dulu UjianKu klasik, `/exam/*`, `/dashboard`) tetap berjalan dengan tenggat waktu server, kunci jawaban tersembunyi, dan penguncian submit tunggal.
- JSON terstruktur dari AI divalidasi dengan skema ketat dan dirender lewat komponen React/SVG deterministik, bukan HTML mentah atau kode buatan AI.
- Latihan bersifat rendah risiko (*low-stakes*): jawaban salah tidak pernah mengunci progres belajar, XP tidak pernah ditampilkan sebagai nilai rapor resmi, dan tidak ada nyawa berbayar atau streak yang menghukum.

---

## Preview Tampilan & Alur Demo

Seluruh tangkapan layar di bawah diambil langsung dari aplikasi asli (`https://eduhub.hammad.studio`) memakai data seed sintetis (**Ekspedisi Ekosistem: Rantai Makanan** dan **Kelas VIII A - Demo**), tanpa data pribadi orang asli.

| Tahap Demo | Laptop (`1440×900`) | HP (`390×844`) |
|---|---|---|
| **1. Landing Page EduHub** (`/`) | ![Landing page laptop](docs/demo/01-landing-laptop.webp) | ![Landing page HP](docs/demo/01-landing-hp.webp) |
| **2. Tinjauan Guru atas Revisi & Sumber** (`/teacher/adventures/:id/review`) | ![Tinjau petualangan laptop](docs/demo/04-tinjau-petualangan-laptop.webp) | ![Tinjau petualangan HP](docs/demo/04-tinjau-petualangan-hp.webp) |
| **3. Peta Petualangan & Misi Pemulihan** (`/learn/adventures/:id`) | ![Peta petualangan laptop](docs/demo/06-peta-petualangan-laptop.webp) | ![Peta petualangan HP](docs/demo/06-peta-petualangan-hp.webp) |
| **4. Latihan Interaktif Mode Fokus** (`/learn/adventures/:id/play/:nodeId`) | ![Latihan aktivitas laptop](docs/demo/07-latihan-aktivitas-laptop.webp) | ![Latihan aktivitas HP](docs/demo/07-latihan-aktivitas-hp.webp) |
| **5. Progres Kelas Guru (Denominator Nyata)** (`/teacher/classes/:id`) | ![Progres kelas guru laptop](docs/demo/09-progres-kelas-guru-laptop.webp) | ![Progres kelas guru HP](docs/demo/09-progres-kelas-guru-hp.webp) |
| **6. Latihan Ujian Klasik** (`/exam/setup`) | ![Latihan ujian laptop](docs/demo/12-latihan-ujian-laptop.webp) | ![Latihan ujian HP](docs/demo/12-latihan-ujian-hp.webp) |

### Urutan Alur Demo & Layar Pendukung Lainnya

1. **Perkenalan produk:** buka [Landing Page](docs/demo/01-landing-laptop.webp) ([HP](docs/demo/01-landing-hp.webp)) untuk menjelaskan perubahan catatan pasif menjadi jalur belajar bertahap.
2. **Buat petualangan dari materi/topik:** buka `/learn/new` ([laptop](docs/demo/02-buat-petualangan-laptop.webp) · [HP](docs/demo/02-buat-petualangan-hp.webp)) untuk menampilkan pilihan unggah PDF/Word/PowerPoint (maks. 10 MB) atau tulis topik.
3. **Studio guru & tinjauan draf:** masuk sebagai **Guru Rina** di `/teacher` ([laptop](docs/demo/03-studio-guru-laptop.webp) · [HP](docs/demo/03-studio-guru-hp.webp)), lalu tinjau soal beserta sitasi sumber (`S1`–`S4`) sebelum dibagikan ke kelas ([laptop](docs/demo/04-tinjau-petualangan-laptop.webp) · [HP](docs/demo/04-tinjau-petualangan-hp.webp)).
4. **Orientasi & kelas murid:** masuk sebagai **Nara** di `/learn/start` ([laptop](docs/demo/05-pilih-kelas-laptop.webp) · [HP](docs/demo/05-pilih-kelas-hp.webp)), cek ruang kelas di `/learn/classes` ([laptop](docs/demo/08-kelas-murid-laptop.webp) · [HP](docs/demo/08-kelas-murid-hp.webp)), dan buka ruang chat kelas ([laptop](docs/demo/10-chat-kelas-laptop.webp) · [HP](docs/demo/10-chat-kelas-hp.webp)).
5. **Peta perjalanan, latihan & misi pemulihan:** buka peta *Ekspedisi Ekosistem: Rantai Makanan* (menampilkan XP, *Pemahamanmu*, dan tawaran **Misi pemulihan: Aliran Rantai Makanan** dari 2 jawaban observasi awal seed), lalu kerjakan soal mode fokus ([laptop](docs/demo/07-latihan-aktivitas-laptop.webp) · [HP](docs/demo/07-latihan-aktivitas-hp.webp)).
6. **Dashboard progres guru & profil murid:** kembali ke akun guru untuk menunjukkan denominator nyata (`1 dari 2 murid sudah mulai, 0 selesai`, **Bima** *Belum mulai*, **Nara** perlu bantuan di *Aliran Rantai Makanan*), lalu lihat ringkasan profil & medali murid ([laptop](docs/demo/11-profil-murid-laptop.webp) · [HP](docs/demo/11-profil-murid-hp.webp)).
7. **Mode ujian klasik:** tunjukkan `/exam/setup` ([laptop](docs/demo/12-latihan-ujian-laptop.webp) · [HP](docs/demo/12-latihan-ujian-hp.webp)) sebagai mode latihan ulangan yang tetap berjalan di samping mode petualangan.

---

## Arsitektur Sistem

```mermaid
flowchart TD
  User["Browser Siswa / Guru"] --> NextUI["UI Next.js 16 App Router"]
  NextUI --> API["Route Handlers & Server Actions"]
  API --> Authz["NextAuth v5 + Cek Kapabilitas & Keanggotaan DB"]

  Authz --> AdvSvc["Layanan Petualangan, Kelas & Progres"]
  Authz --> ExamAdp["Adapter Mesin Penilaian UjianKu"]

  AdvSvc --> DB["Neon PostgreSQL + Drizzle ORM (dbTx Pool)"]
  ExamAdp --> DB
  AdvSvc --> Jobs["Tabel generation_jobs Persisten (Lease Locks)"]

  Jobs --> Runner["Job Stage Runner Terautentikasi"]
  Runner --> Gemini["Generator JSON Terstruktur Gemini"]
  Gemini --> Verify["Validasi Skema Zod + DAG + Verifikasi Kunci Buta"]
  Verify --> DB
```

---

## Alur Belajar Adaptif & Misi Pemulihan

```mermaid
sequenceDiagram
  actor S as Siswa
  participant UI as Player Aktivitas
  participant API as API Server (dbTx)
  participant DB as PostgreSQL
  participant T as Dashboard Guru

  S->>UI: Kirim jawaban (PG / Benar-Salah / Menjodohkan)
  UI->>API: POST /api/activities/:id/submit (requestId)
  API->>DB: Verifikasi kepemilikan, kunci sesi, nilai di server
  DB-->>API: Simpan hasil item, topic_evidence, XP unik, streak harian
  API-->>UI: Penjelasan instan + rekomendasi langkah berikutnya
  alt Bukti topik >= 3 item dan ketepatan < 60%
    UI-->>S: Tawarkan Misi Pemulihan terfokus (soal cadangan baru)
  else Bukti awal atau sudah baik
    UI-->>S: Lanjut ke peta perjalanan (tanpa kunci hukuman)
  end
  T->>API: GET /api/classes/:id/publications/:pubId/progress
  API->>DB: Agregasi daftar siswa aktif dengan denominator nyata
  DB-->>T: Jumlah mulai, selesai, dan observasi per topik
```

---

## Aturan AI Agent & 8 Repositori Wajib (Anti-Slop & Keamanan)

Setiap AI coding agent (Claude Code, Antigravity, Cursor, Codex, Gemini CLI) yang dipakai di repo ini WAJIB membaca [AGENTS.md](AGENTS.md) (atau [CLAUDE.md](CLAUDE.md)):

1. **Gerbang Identitas:** Sebelum menyentuh file apa pun, agent menanyakan siapa yang bekerja (**Hammad**, **Ziyad**, atau **Dzaki**).
2. **Gerbang ACC Hammad:** Agent membaca [docs/TASK_BOARD.md](docs/TASK_BOARD.md), hanya mengerjakan 1 tugas yang berstatus `🟡 SIAP DIKERJAKAN` / `🔴 REVISI`, menolak tugas `🔒 TERKUNCI`, dan berhenti setelah 1 tugas selesai untuk dicek Hammad.
3. **Kunci Kepemilikan File:** Agent tidak boleh mengedit file milik rekan tim lain; wajib menulis *Permintaan Serah Terima Antarmuka* bila butuh perubahan lintas area.
4. **Standar Anti-Slop & Keamanan Wajib:** Semua kode dan tampilan mengikuti standar dari 8 repositori berikut:

| Repositori Skill / Anti-Slop / Keamanan | Fokus Utama |
|---|---|
| [sukirman1901/frontend-expert](https://github.com/sukirman1901/frontend-expert) | Arsitektur frontend, kualitas React/Next.js, performa |
| [heydamir/unslop](https://github.com/heydamir/unslop) | Hapus boilerplate AI generik, template klise, dan kode mati |
| [miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) | Hard Gates, Purpose-Gate (alasan 1 baris), Craftsmanship C-1..C-5, Three Dials |
| [anthropics/skills](https://github.com/anthropics/skills) | Alur kerja terstruktur, dokumentasi rapi, verifikasi ketat |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Hierarki visual, tipografi, interaksi mikro taktil, UX responsif |
| [obra/superpowers](https://github.com/obra/superpowers) | Perencanaan berbasis spesifikasi, TDD, debugging sistematis, verifikasi nyata |
| [mattpocock/skills](https://github.com/mattpocock/skills) | TypeScript ketat, batas validasi tipe rapi, pengujian tajam |
| [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill) | Audit keamanan mendalam, IDOR/authz, header/CSP, validasi input & bebas kebocoran data |

---

## Stack Teknologi (Monolit Modular)

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript (`strict`)
- **Styling & Motion:** Tailwind CSS 4 + token CSS semantik + Framer Motion + aset SVG statis original
- **Autentikasi:** NextAuth v5 (Google OAuth + Credentials JWT) + cek `user_capabilities` & keanggotaan kelas di DB
- **Database:** Neon PostgreSQL + Drizzle ORM (migrasi aditif + `neon-serverless` Pool transaksional)
- **Validasi & AI:** Skema Zod ketat + Google Gemini (`gemini-3.5-flash-lite`, opsi `gemini-3.1-flash-lite`) lewat adapter terstruktur
- **Pengujian:** Runner tes bawaan Node (`node --test`) + adapter Gemini palsu + matriks keamanan/IDOR + Playwright E2E

---

## Indeks Dokumentasi

| Dokumen | Kegunaan |
|---|---|
| **[docs/TASK_BOARD.md](docs/TASK_BOARD.md)** | **Papan tugas bertahap (`H0`–`H5`, `Z1`–`Z8`, `D1`–`D8`), langkah konkret & Gerbang ACC Hammad** |
| [AGENTS.md](AGENTS.md) & [CLAUDE.md](CLAUDE.md) | Aturan wajib AI agent, Gerbang Identitas, Gerbang ACC, kunci file, anti-slop |
| [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md) | Matriks kepemilikan file ketat, 7 repo anti-slop, standar kualitas, protokol Git/PR |
| [docs/IMPLEMENTATION_AUDIT.md](docs/IMPLEMENTATION_AUDIT.md) | Audit Fase 0 codebase UjianKu, hasil baseline build/tes/CVE, konflik spesifikasi, rencana migrasi |
| [EDUHUB-HANDOFF.md](EDUHUB-HANDOFF.md) | Dokumen serah terima asli dan prinsip yang tidak bisa ditawar |
| [docs/00_PRODUCT_CONCEPT.md](docs/00_PRODUCT_CONCEPT.md) | Visi, posisi produk, perbedaan Mode Mandiri vs Mode Kelas |
| [docs/01_PROBLEM_VALIDATION.md](docs/01_PROBLEM_VALIDATION.md) | Hipotesis masalah, persona pengguna, protokol validasi riset |
| [docs/02_SCOPE.md](docs/02_SCOPE.md) | Batas ruang lingkup P0/P1/P2, fitur yang dikecualikan, gerbang rilis (G0–G4) |
| [docs/03_PRD.md](docs/03_PRD.md) | Kebutuhan fungsional (`FR-01`–`FR-18`), aturan status, NFR |
| [docs/04_UX_FLOWS.md](docs/04_UX_FLOWS.md) | Rute halaman, spesifikasi layar, diagram alur pengguna, contoh copy ID, aksesibilitas |
| [docs/05_DESIGN_SYSTEM.md](docs/05_DESIGN_SYSTEM.md) | Identitas visual bergaya jalur belajar universal, panduan maskot original, token warna/tipografi, daftar komponen |
| [docs/06_GAMIFICATION.md](docs/06_GAMIFICATION.md) | Buku besar XP, bintang penyelesaian, streak harian non-hukuman, pencegahan farming |
| [docs/07_AI_ADAPTIVE_ENGINE.md](docs/07_AI_ADAPTIVE_ENGINE.md) | Kontrak AI, validasi DAG, verifikasi kunci buta, adaptasi deterministik |
| [docs/08_ARCHITECTURE.md](docs/08_ARCHITECTURE.md) | Monolit modular, antrean job persisten, adapter penilaian, konfigurasi deploy |
| [docs/09_DATABASE.md](docs/09_DATABASE.md) | Skema ER logis, invarian kepemilikan, indeks kueri, strategi migrasi aditif |
| [docs/10_API_CONTRACTS.md](docs/10_API_CONTRACTS.md) | Daftar endpoint API, format respons/error, aturan konkurensi & idempotensi |
| [docs/11_SECURITY_PRIVACY.md](docs/11_SECURITY_PRIVACY.md) | Model ancaman, isolasi data kelas, privasi pelajar/anak, kebijakan retensi |
| [docs/12_TESTING_RELEASE.md](docs/12_TESTING_RELEASE.md) | Matriks uji (`T01`–`T28`), gerbang kualitas, observabilitas, prosedur rollback |
| [docs/13_ROADMAP_COMPETITION.md](docs/13_ROADMAP_COMPETITION.md) | Urutan sprint, naskah demo 3–5 menit, bukti penjurian IDN Fest |
| [docs/14_CONTENT_DEMO.md](docs/14_CONTENT_DEMO.md) | Contoh materi demo umum & akun fiktif pengujian |
| [docs/15_DECISIONS_OPEN_QUESTIONS.md](docs/15_DECISIONS_OPEN_QUESTIONS.md) | Keputusan arsitektur (`D01`–`D10`) dan pertanyaan terbuka (`Q01`–`Q15`) |

---

## Panduan Cepat untuk Anggota Tim

```bash
# 1. Clone repositori
git clone https://github.com/hmad28/eduhub.git
cd eduhub

# 2. Cek tugas aktifmu di docs/TASK_BOARD.md, lalu buat branch sesuai kode tugas
git checkout -b feat/ziyad-z6-tes-backend   # atau feat/dzaki-d7-aksesibilitas
```

Alur saat memakai AI Agent:
1. Pastikan agent membaca `AGENTS.md` / `CLAUDE.md`.
2. Jawab pertanyaan identitas (**Hammad**, **Ziyad**, atau **Dzaki**).
3. Kerjakan hanya 1 tugas terbuka di `docs/TASK_BOARD.md`, jalankan cek (`tsc`, `lint`, `test`, `build`), lalu setor ke Hammad untuk ACC sebelum lanjut.
