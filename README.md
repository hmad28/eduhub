# EduHub

> **Setiap pelajaran adalah petualangan baru.**

EduHub mengembangkan **UjianKu** menjadi platform belajar interaktif berbasis petualangan dengan lapisan kelas ringan. Unggah materi belajar (PDF, DOCX, PPTX) atau pilih topik untuk membuat perjalanan belajar terstruktur dan tervalidasi, selesaikan aktivitas singkat dengan penjelasan instan, kerjakan tantangan akhir yang dinilai di server, lalu dapatkan **Misi Pemulihan (Comeback Mission)** sesuai bukti jawaban nyata.

> **Status Saat Ini:** Audit Fase 0 terhadap arsitektur dan codebase UjianKu selesai ([docs/IMPLEMENTATION_AUDIT.md](docs/IMPLEMENTATION_AUDIT.md)). Seluruh spesifikasi produk (`docs/00`–`15`), pembagian tugas tim, dan aturan anti-slop untuk AI agent sudah aktif. Integrasi kode aplikasi dimulai pada **Slice 0**.

---

## Mengapa EduHub Dibangun

Catatan statis sering terasa berat untuk dimulai, nilai ujian mentah jarang memberi tahu topik apa yang harus dipelajari ulang, dan menyusun aktivitas kelas yang menarik menyita banyak waktu guru. EduHub menyatukan seluruh alur tersebut dalam satu pipeline yang dapat diverifikasi tanpa berubah menjadi ERP sekolah yang rumit:

| Mode | Cara Masuk | Tinjauan & Keamanan | Visibilitas Data |
|---|---|---|---|
| **Belajar Mandiri (Independent)** | Pilih topik atau unggah materi pribadi (tanpa perlu akun sekolah) | Label konten buatan AI, referensi bagian sumber, pelaporan kesalahan soal | Pribadi milik siswa; tidak pernah dibagikan otomatis ke guru |
| **Mode Kelas (Classroom)** | Gabung kelas guru menggunakan kode undangan yang di-hash | Guru meninjau/mengedit revisi draft persis sebelum terbit permanen | Progres dan denominator nyata tingkat kelas hanya terlihat oleh guru pemilik kelas |

**Batas Produk Utama:**
- Rute latihan klasik UjianKu (`/exam/*`, `/dashboard`) tetap berjalan dengan tenggat waktu server, kunci jawaban tersembunyi, dan penguncian submit tunggal.
- JSON terstruktur dari AI divalidasi dengan skema ketat dan dirender lewat komponen React/SVG deterministik, bukan HTML mentah atau kode buatan AI.
- Latihan bersifat rendah risiko (*low-stakes*): jawaban salah tidak pernah mengunci progres belajar, XP tidak pernah ditampilkan sebagai nilai rapor resmi, dan tidak ada nyawa berbayar atau streak yang menghukum.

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

## Pembagian Tim & Alur Kerja Paralel

EduHub dikerjakan oleh tim beranggotakan 3 orang dengan batas kepemilikan file ketat agar fitur, tampilan UI/UX, dan arsitektur dapat berjalan paralel tanpa konflik merge.

| Anggota | Peran | Area Kepemilikan |
|---|---|---|
| **Hammad** | **Team Leader & Arsitek Perangkat Lunak** | Arsitektur sistem, skema Drizzle & migrasi aditif (`lib/db/**`), NextAuth + otorisasi berbasis DB (`lib/auth.ts`, `lib/authz/**`, `proxy.ts`), rate limiting, header keamanan & patch CVE (`next.config.ts`, `package.json`), kontrak bersama (`types/**`), stabilitas UjianKu klasik, review PR & merge ke `main`, deployment & strategi demo IDN Fest. |
| **Ziyad** | **Engineer Fitur, Backend, AI & Penilaian** | Pipeline Dynamic AI Adventure (`lib/ai/**`), durable job runner (`lib/jobs/**`), ekstraksi materi bersegmen (`lib/exam/material.ts`), penilaian deterministik & adapter Tantangan Akhir (`lib/assessment/**`), mesin pemulihan adaptif & buku besar XP/streak (`lib/progression/**`), API Kelas & EduHub (`app/api/**`), hook data klien (`hooks/eduhub/**`), pengujian (`tests/**`), skrip seed demo. |
| **Dzaki** | **Engineer Frontend, UI/UX, Design System & Motion** | Token desain & CSS reduced-motion (`app/globals.css`), viewport/font (`app/layout.tsx`), aset SVG original maskot **Pip** & **Cyber City** (`public/eduhub/**`), komponen UI reusable (`components/eduhub/**`), Landing (`/`), Peta & Player Petualangan Siswa (`app/learn/**`), Teacher Studio yang tenang (`app/teacher/**`), Pengaturan (`app/settings/**`), responsivitas mobile & aksesibilitas keyboard. |

```mermaid
flowchart LR
  H["Hammad (Leader / Arsitek)"] --> Contracts["Skema DB, Otorisasi, Tipe Bersama"]
  Contracts --> Z["Ziyad (Fitur / Backend / AI)"]
  Contracts --> D["Dzaki (UI/UX / Frontend / Motion)"]

  Z --> ZBranch["feat/ziyad-* (API, AI, Penilaian, Tes)"]
  D --> DBranch["feat/dzaki-* (Token, SVG, Peta, UI Player)"]

  ZBranch --> Gate["Review Hammad: Kepemilikan + Anti-Slop + CI"]
  DBranch --> Gate
  Gate --> Main["main"]
```

Aturan lengkap batas file, rincian tugas tiap slice, dan protokol serah terima antar anggota ada di [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md).

---

## Aturan AI Agent & Daftar Wajib Anti-Slop

Setiap AI coding agent (Claude Code, Antigravity, Cursor, Codex, Gemini CLI) yang dipakai di repo ini WAJIB membaca [AGENTS.md](AGENTS.md) (atau [CLAUDE.md](CLAUDE.md)):

1. **Gerbang Identitas Pertama:** Sebelum menyentuh file apa pun, agent wajib menanyakan siapa yang sedang bekerja (**Hammad**, **Ziyad**, atau **Dzaki**) lalu mengunci edit hanya pada file milik orang tersebut.
2. **Dilarang Mengubah File Milik Rekan Tim:** Jika tugas membutuhkan perubahan di luar area miliknya, agent wajib berhenti dan menuliskan *Permintaan Serah Terima Antarmuka* (*Interface Handoff Request*) alih-alih mengubah file rekan tim.
3. **Bebas AI Slop:** Semua kode dan tampilan wajib menerapkan standar dari 7 repositori wajib berikut:

| Repositori Skill / Anti-Slop | Fokus Utama |
|---|---|
| [sukirman1901/frontend-expert](https://github.com/sukirman1901/frontend-expert) | Arsitektur frontend, kualitas React/Next.js, performa |
| [heydamir/unslop](https://github.com/heydamir/unslop) | Hapus boilerplate AI generik, template klise, dan kode mati |
| [miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) | Hard Gates, Purpose-Gate (alasan 1 baris), Craftsmanship C-1..C-5, Three Dials |
| [anthropics/skills](https://github.com/anthropics/skills) | Alur kerja terstruktur, dokumentasi rapi, verifikasi ketat |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | Hierarki visual, tipografi, interaksi mikro taktil, UX responsif |
| [obra/superpowers](https://github.com/obra/superpowers) | Perencanaan berbasis spesifikasi, TDD, debugging sistematis, verifikasi nyata |
| [mattpocock/skills](https://github.com/mattpocock/skills) | TypeScript ketat, batas validasi tipe rapi, pengujian tajam |

---

## Peta Jalan Slice Vertikal P0

```mermaid
flowchart LR
  G0["G0: Audit Fase 0 (Selesai)"] --> S0["Slice 0: Gabung Repo & Baseline Keamanan"]
  S0 --> S1["Slice 1: Fondasi, Token & Dunia Demo"]
  S1 --> S2["Slice 2: Pipeline Petualangan AI & Peta (G1)"]
  S2 --> S3["Slice 3: Player, Pemulihan & Tantangan Akhir (G2)"]
  S3 --> S4["Slice 4: Teacher Studio & Kelas (G3)"]
  S4 --> S5["Slice 5: Poles, Aksesibilitas, QA & Demo (G4)"]
```

---

## Stack Teknologi (Monolit Modular)

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript (`strict`)
- **Styling & Motion:** Tailwind CSS 4 + token CSS semantik + Framer Motion + aset SVG statis original
- **Autentikasi:** NextAuth v5 (Google OAuth + Credentials JWT) + cek `user_capabilities` & keanggotaan kelas di DB
- **Database:** Neon PostgreSQL + Drizzle ORM (migrasi aditif + `neon-serverless` Pool transaksional)
- **Validasi & AI:** Skema Zod ketat + Google Gemini (`gemini-2.5-flash`) lewat adapter terstruktur
- **Pengujian:** Runner tes bawaan Node (`node --test`) + adapter Gemini palsu + matriks keamanan/IDOR + Playwright E2E

---

## Indeks Dokumentasi

| Dokumen | Kegunaan |
|---|---|
| [AGENTS.md](AGENTS.md) & [CLAUDE.md](CLAUDE.md) | Aturan wajib AI agent, Gerbang Identitas, kunci kepemilikan file, gerbang anti-slop |
| [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md) | Pembagian tugas 3 orang, matriks kepemilikan file, checklist anti-slop, alur Git/PR |
| [docs/IMPLEMENTATION_AUDIT.md](docs/IMPLEMENTATION_AUDIT.md) | Audit Fase 0 codebase UjianKu, hasil baseline build/tes/CVE, konflik spesifikasi, rencana migrasi |
| [EDUHUB-HANDOFF.md](EDUHUB-HANDOFF.md) | Dokumen serah terima asli dan prinsip yang tidak bisa ditawar |
| [docs/00_PRODUCT_CONCEPT.md](docs/00_PRODUCT_CONCEPT.md) | Visi, posisi produk, perbedaan Mode Mandiri vs Mode Kelas |
| [docs/01_PROBLEM_VALIDATION.md](docs/01_PROBLEM_VALIDATION.md) | Hipotesis masalah, persona pengguna, protokol validasi riset |
| [docs/02_SCOPE.md](docs/02_SCOPE.md) | Batas ruang lingkup P0/P1/P2, fitur yang dikecualikan, gerbang rilis (G0–G4) |
| [docs/03_PRD.md](docs/03_PRD.md) | Kebutuhan fungsional (`FR-01`–`FR-18`), aturan status, NFR |
| [docs/04_UX_FLOWS.md](docs/04_UX_FLOWS.md) | Rute halaman, spesifikasi layar, diagram alur pengguna, contoh copy ID, aksesibilitas |
| [docs/05_DESIGN_SYSTEM.md](docs/05_DESIGN_SYSTEM.md) | Identitas visual, panduan maskot Pip, token warna/tipografi, daftar komponen |
| [docs/06_GAMIFICATION.md](docs/06_GAMIFICATION.md) | Buku besar XP, bintang penyelesaian, streak harian non-hukuman, pencegahan farming |
| [docs/07_AI_ADAPTIVE_ENGINE.md](docs/07_AI_ADAPTIVE_ENGINE.md) | Kontrak AI, validasi DAG, verifikasi kunci buta, adaptasi deterministik |
| [docs/08_ARCHITECTURE.md](docs/08_ARCHITECTURE.md) | Monolit modular, antrean job persisten, adapter penilaian, konfigurasi deploy |
| [docs/09_DATABASE.md](docs/09_DATABASE.md) | Skema ER logis, invarian kepemilikan, indeks kueri, strategi migrasi aditif |
| [docs/10_API_CONTRACTS.md](docs/10_API_CONTRACTS.md) | Daftar endpoint API, format respons/error, aturan konkurensi & idempotensi |
| [docs/11_SECURITY_PRIVACY.md](docs/11_SECURITY_PRIVACY.md) | Model ancaman, isolasi data kelas, privasi pelajar/anak, kebijakan retensi |
| [docs/12_TESTING_RELEASE.md](docs/12_TESTING_RELEASE.md) | Matriks uji (`T01`–`T28`), gerbang kualitas, observabilitas, prosedur rollback |
| [docs/13_ROADMAP_COMPETITION.md](docs/13_ROADMAP_COMPETITION.md) | Urutan sprint, naskah demo 3–5 menit, bukti penjurian IDN Fest |
| [docs/14_CONTENT_DEMO.md](docs/14_CONTENT_DEMO.md) | Materi demo original Cyber City Networking & akun fiktif pengujian |
| [docs/15_DECISIONS_OPEN_QUESTIONS.md](docs/15_DECISIONS_OPEN_QUESTIONS.md) | Keputusan arsitektur (`D01`–`D10`) dan pertanyaan terbuka (`Q01`–`Q15`) |

---

## Panduan Cepat untuk Anggota Tim

```bash
# 1. Clone repositori
git clone https://github.com/hmad28/eduhub.git
cd eduhub

# 2. Buat branch fitur pribadi (jangan push langsung ke main saat coding berjalan)
git checkout -b feat/ziyad-nama-fitur   # atau feat/dzaki-nama-ui / feat/hammad-nama-tugas
```

Saat memulai sesi dengan AI agent:
1. Pastikan AI agent membaca `AGENTS.md` / `CLAUDE.md`.
2. Jawab pertanyaan identitas (**Hammad**, **Ziyad**, atau **Dzaki**) sebelum memberi instruksi coding.
3. Pastikan semua perubahan di PR tetap berada di dalam area file milikmu dan lolos verifikasi (`tsc`, `lint`, `test`, `build`) sebelum meminta review Hammad.
