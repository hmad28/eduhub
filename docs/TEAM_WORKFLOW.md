# EduHub — Pembagian Tugas Tim, Kepemilikan File & Alur Kerja Anti-Slop

Dokumen ini menjelaskan **aturan main tim beranggotakan 3 orang**, batas kepemilikan file, dan standar anti-slop.  
Untuk melihat **tugas mana yang sedang aktif dikerjakan hari ini dan status ACC Hammad**, buka **[docs/TASK_BOARD.md](TASK_BOARD.md)**.

> **Mulai 24 Desember 2026** tampilan EduHub dikunci di **[DESAIN_TERKUNCI.md](DESAIN_TERKUNCI.md)**. `Z3`–`Z5` dan `D3`–`D5` sudah dikerjakan bersama redesign. Pekerjaan tim sekarang menguji, merapikan, dan menguatkan, bukan membangun ulang.

---

## 1. Struktur Tim & Peran

| Anggota | Peran | Tanggung Jawab Inti | Daftar Tugas |
|---|---|---|---|
| **Hammad** | **Team Leader & Arsitek** | Arsitektur, kontrak TypeScript bersama, skema DB & migrasi, auth/keamanan, stabilitas UjianKu klasik, **review & ACC setiap tugas sebelum lanjut**, merge ke `main`, deploy & demo IDN Fest. | `H0`–`H5` |
| **Ziyad** | **Engineer Fitur, Backend & AI** | Ekstraksi materi, pipeline Generate Petualangan AI, job persisten, penilaian & Tantangan Akhir, mesin pemulihan adaptif & XP/streak, seluruh API EduHub & Kelas, hooks klien, tes otomatis & seed demo. | `Z1`–`Z8` |
| **Dzaki** | **Engineer Frontend & UI/UX** | Token desain & layout aksesibel, aset SVG original jalur belajar universal & karakter pendamping, komponen UI, Landing Page, Peta Jalur Belajar, Player Aktivitas (PG/B-S/Menjodohkan), Teacher Studio yang tenang, responsivitas mobile & motion. | `D1`–`D8` |

---

## 2. Alur Kerja Bertahap dengan Gerbang ACC Hammad

Ziyad dan Dzaki **tidak perlu mengerjakan semuanya sekaligus**. Tim berjalan satu tahap demi satu tahap — tugas berikutnya selalu **terkunci** sampai tugas sebelumnya dicek dan di-ACC Hammad:

```mermaid
flowchart LR
  H0["Hammad: H0 Fondasi Awal"] --> Open1["Buka Kunci Z1 & D1"]
  Open1 --> Z1["Ziyad: Z1"]
  Open1 --> D1["Dzaki: D1"]
  Z1 --> Check["Cek & ACC Hammad"]
  D1 --> Check
  Check -->|Revisi| Fix["Perbaiki Tugas Sama"]
  Fix --> Check
  Check -->|ACC & Merge| Next["Buka Tahap Berikutnya (H1 -> Z2 & D2 -> dst.)"]
```

Rincian langkah konkret untuk setiap tugas (`H0`–`H5`, `Z1`–`Z8`, `D1`–`D8`), checklist ACC Hammad, dan template laporan setor ada di **[docs/TASK_BOARD.md](TASK_BOARD.md)**.

---

## 3. Matriks Kepemilikan File & Folder Ketat

Setiap anggota tim (dan setiap AI coding agent yang dipakai) WAJIB mematuhi batas hak tulis berikut.

| Area / Path | Pemilik (Hak Tulis) | Anggota Lain | Aturan Lintas Batas |
|---|---|---|---|
| `lib/db/**`, `drizzle.config.ts` | **Hammad** | Hanya baca (*Read-only*) | Ziyad/Dzaki usulkan kebutuhan kolom/tabel lewat catatan PR; Hammad menulis migrasi aditif. |
| `lib/auth.ts`, `lib/authz/**`, `proxy.ts`, `lib/rate-limit.ts`, `lib/feature-flags.ts`, `lib/storage/**`, `app/api/uploadthing/**` | **Hammad** | Hanya baca | Keamanan, saklar fitur/kuota, isolasi data antar kelas/pengguna, dan penyimpanan UploadThing terpusat di bawah kontrol Leader. |
| `next.config.ts`, `package.json`, `package-lock.json`, `eslint.config.mjs`, `.env.example` | **Hammad** | Hanya baca | Penambahan dependensi (`zod`, dll.) dan header keamanan wajib izin Leader. |
| `app/admin/**`, `app/api/admin/**`, `app/api/traffic/**`, `lib/traffic/**` | **Hammad** | Hanya baca | Dashboard superadmin dan hitungan pengunjung. Tampilannya mengikuti desain terkunci. |
| `types/**` (kontrak bersama API/DTO/domain) | **Hammad** (bersama Ziyad & Dzaki) | Ajukan lewat PR | Kontrak tipe disepakati bersama sebelum backend dan frontend menggunakannya. |
| `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/**` | **Hammad** | Lapor progres lewat PR | Hanya Hammad yang boleh mengubah status ACC & membuka kunci tugas di `docs/TASK_BOARD.md`. |
| Rute Latihan ujian (dulu UjianKu klasik: `app/exam/**`, `app/(app)/exam/**`, `app/dashboard/**`, `components/exam/**`, `lib/exam/bank.ts`, `lib/exam/select.ts`, `lib/exam/store.ts`) | **Hammad** (penjaga stabilitas) | Jangan dirusak | Pertahankan fitur latihan klasik; Ziyad menyambungkannya lewat adapter (`lib/assessment/`). |
| `lib/ai/**`, `lib/adventure/**`, `lib/assessment/**`, `lib/classroom/**`, `lib/progression/**`, `lib/jobs/**`, `lib/exam/material.ts`, `lib/exam/history.ts`, `lib/exam/weak-concepts.ts` | **Ziyad** | Hanya baca | Seluruh prompt AI, validator Zod, penilaian, buku besar XP, streak, dan logika adaptasi tinggal di sini. |
| `app/api/adventures/**`, `app/api/generations/**`, `app/api/learning-contexts/**`, `app/api/activities/**`, `app/api/classes/**`, `app/api/issues/**`, `app/api/me/**`, `app/api/materials/**`, `app/api/leaderboard/**`, `app/api/internal/jobs/**` | **Ziyad** | Hanya baca | Semua mutasi memakai format respons `10_API_CONTRACTS.md`, validasi Zod, guard `lib/authz`, dan transaksi DB (`dbTx`). |
| `hooks/eduhub/**`, `tests/**`, `scripts/seed-eduhub.ts` | **Ziyad** | Dzaki mengonsumsi `hooks/eduhub/**` | Ziyad menyediakan hook/fetcher bertipe kuat agar Dzaki fokus penuh pada UI/UX. |
| `app/globals.css` (token EduHub), `app/layout.tsx`, `components/eduhub/**`, `components/home/**`, `components/auth/**`, `public/eduhub/**` | **Dzaki** | Hanya baca | Tampilan dikunci: perbaikan boleh, ubah desain wajib izin Hammad. Token original, SVG maskot, seni peta, UI player, kartu, modal, serta state kosong/loading/error. |
| `app/page.tsx`, `app/(app)/learn/**`, `app/teacher/**`, `app/(app)/settings/**` (presentasi & tata letak) | **Dzaki** | Ziyad membantu loader server bila perlu | Jangan taruh logika bisnis, SQL, atau kunci jawaban di komponen klien. Sambungkan UI ke hook/API bertipe milik Ziyad. |

### Aturan Jika Butuh Perubahan di File Milik Rekan Tim
1. **DILARANG mengedit file milik rekan tim secara langsung.**
2. Tulis **Catatan Serah Terima (*Interface Handoff Request*)** singkat berisi: pemilik file, path file, field/kontrak persis yang dibutuhkan, dan alasannya.
3. Biarkan pemilik file tersebut (atau Hammad saat integrasi) yang melakukan perubahan di branch miliknya.

---

## 4. Daftar Skill Wajib, Anti-Slop & Audit Keamanan

Setiap anggota tim dan setiap AI agent di EduHub WAJIB mengikuti standar dari 8 repositori ini:

| Repositori | Pengguna Utama | Yang Ditegakkan |
|---|---|---|
| [sukirman1901/frontend-expert](https://github.com/sukirman1901/frontend-expert) | **Dzaki**, Hammad | Arsitektur frontend bersih, komposisi komponen rapi, tata letak responsif, performa optimal. |
| [heydamir/unslop](https://github.com/heydamir/unslop) | **Semua (3 orang)** | Menghapus boilerplate AI generik, pengisi template klise, kode mati, abstraksi berlebihan, dan copy asal jadi. |
| [miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) | **Dzaki** (Delivery Gate), Hammad | Standar Craftsmanship (`C-1`–`C-5`), Hard Gates (`R-02`, `R-03`, `R-17`, `R-18`, `R-23`–`R-28`, `R-32`–`R-40`), Purpose-Gate (alasan tertulis 1 baris per pilihan visual), dan Three Dials (`ENERGY`, `RHYTHM`, `MOTION`). |
| [anthropics/skills](https://github.com/anthropics/skills) | **Semua (3 orang)** | Eksekusi alur kerja terstruktur, kualitas dokumen/artifak tinggi, dan verifikasi eksplisit. |
| [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | **Dzaki** | Hierarki visual tajam, tipografi terukur, interaksi mikro taktil, alur UX aksesibel. |
| [obra/superpowers](https://github.com/obra/superpowers) | **Ziyad**, **Hammad**, Dzaki | Perencanaan berbasis spesifikasi, TDD, debugging sistematis, slice vertikal kecil, dan verifikasi berbasis bukti sebelum mengklaim selesai. |
| [mattpocock/skills](https://github.com/mattpocock/skills) | **Ziyad**, **Hammad**, Dzaki | TypeScript ketat, discriminated union bersih, validasi batas data, tanpa kebocoran `any`, dan pengujian tajam. |
| [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill) | **Hammad**, **Ziyad**, Semua | Audit keamanan mendalam, pencegahan IDOR/eskalasi hak akses, header/CSP, sanitasi input/file, keamanan auth & nol kebocoran kunci/secret. |

---

## 5. Standar Kualitas Anti-Slop (Tidak Bisa Ditawar)

### 5.1 Anti-Slop Frontend & UI (Dzaki + Review Hammad)
- **Pengaturan Three Dials (`anti-slop`):**
  - **Petualangan Siswa & Landing:** `ENERGY 2–3` / `RHYTHM 2` / `MOTION 2` (ceria, taktil, komposisi bervariasi, transisi 150–350ms, hormati `prefers-reduced-motion`).
  - **Teacher Studio & Dashboard Kelas:** `ENERGY 1` / `RHYTHM 1–2` / `MOTION 1` (tenang, efisien, nol gamifikasi guru).
- **Hard Gates (PR Langsung Ditolak Jika Melanggar):**
  1. **Nol kontrol mati:** Setiap tombol, tab, filter, tautan, dan modal wajib berfungsi nyata atau dihapus.
  2. **Nol data rekayasa & buzzword:** Dilarang angka palsu (`"< 5s Generate AI"`, `"10K+ siswa"`), testimoni fiktif, buzzword (`"AI Powered / Revolusioner / Seamless / Next-Gen"`), atau gaya em-dash (`—`) berlebihan di teks UI.
  3. **Identitas original & umum:** Jalur petualangan ceria/fantasi ringan bergaya Duolingo yang cocok untuk semua mapel SD/SMP/SMA + aset SVG original EduHub. Dilarang menjiplak aset Duolingo, menjerumus ke tema cyber/IT, bento-grid SaaS generik, atau gradasi ungu-pink neon berlebihan.
  4. **Semua state UI wajib ada:** Setiap layar data punya state **Loading**, **Kosong (Empty)**, dan **Error + Coba Lagi**.
  5. **Aksesibilitas sejak awal:** Kontras WCAG AA (`4.5:1` teks normal, `3:1` besar/kontrol), target sentuh mobile `>=44px`, fokus keyboard jelas, `Escape` tutup modal, Menjodohkan jalan via tap & keyboard (bukan drag-only), `aria-live`, hormati `prefers-reduced-motion`, nol scroll horizontal di `360px`–`1440px`, pinch-zoom aktif.
  6. **Alasan desain 1 baris:** Di laporan PR, Dzaki menuliskan alasan 1 baris untuk pilihan warna, layout, animasi, dan ilustrasi utama.

### 5.2 Anti-Slop Backend, AI & Fitur (Ziyad + Review Hammad)
- **Validasi TypeScript & Zod Ketat:** Validasi setiap input API dan JSON Gemini dengan penolakan field asing; nol `as any` pada payload mentah.
- **Nol Async Palsu & Kegagalan Diam-Diam:** Tanpa promise *fire-and-forget*, tanpa meloloskan item AI tak terverifikasi, tanpa memotong dokumen >40rb karakter secara diam-diam.
- **Otoritas Server & Isolasi Data:** Nilai, XP, streak, bukti topik, dan izin kelas dihitung sepenuhnya di server dalam transaksi `dbTx`. Nol kunci jawaban/draft guru di DTO siswa, HTML, atau log.
- **Kode Bersih & Terbukti:** Tanpa komentar narasi AI generik, tanpa duplikasi mesin ujian, wajib ada tes unit/integrasi nyata untuk jalur sukses, input rusak, konkurensi, dan penolakan akses orang luar.

---

## 6. Protokol Branching & Pull Request Git

```mermaid
flowchart TD
  M["main (dilindungi, selalu lolos build)"] --> BH["feat/hammad-h0-fondasi"]
  M --> BZ["feat/ziyad-z1-materi"]
  M --> BD["feat/dzaki-d1-design-system"]

  BH --> Check["Cek Wajib: tsc + lint + test + build"]
  BZ --> Check
  BD --> Check

  Check --> Review["Cek & ACC Hammad di docs/TASK_BOARD.md"]
  Review --> Merge["Merge ke main & Buka Kunci Tugas Berikutnya"]
```

### Penamaan Branch
Gunakan kode tugas dari `docs/TASK_BOARD.md`:
- Hammad: `feat/hammad-h0-<topik>`, `feat/hammad-h1-<topik>`
- Ziyad: `feat/ziyad-z1-<topik>`, `feat/ziyad-z2-<topik>`
- Dzaki: `feat/dzaki-d1-<topik>`, `feat/dzaki-d2-<topik>`

### Konvensi Commit
- `feat(material): tambah ekstraksi bersegmen dan api daftar materi (Z1)`
- `feat(ui): pasang token desain eduhub dan aset svg original (D1)`
- `chore(foundation): gabung codebase ujianku, patch cve, dan pasang dbTx (H0)`
