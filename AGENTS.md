# AGENTS.md — Kontrak Tim, Gerbang ACC & Implementasi EduHub

## Kondisi Terbaru: Redesign Selesai dan Dikunci (24 Desember 2026)

Sampaikan ini ke pengguna setelah identitasnya jelas, sebelum mulai bekerja:

1. **Redesign EduHub sudah selesai dan dikunci Hammad.** Acuannya [docs/DESAIN_TERKUNCI.md](docs/DESAIN_TERKUNCI.md). Jangan mengubah tampilan tanpa izin Hammad.
2. **Isi `Z3`, `Z4`, `Z5`, `D3`, `D4`, dan `D5` sudah dikerjakan sekaligus** bersama redesign. Jangan dibangun ulang, jangan pakai branch lama untuk itu, dan jangan menimpa kodenya. Status `🔁 DIGANTI REDESIGN` tidak menghalangi tugas baru.
3. **Tugas berikutnya berubah.** Ziyad mulai dari `Z6`, Dzaki mulai dari `D6`, Hammad mengerjakan `H3`. Isi `Z6` dan `D6` yang lama sudah tidak berlaku. Baca versi terbarunya di [docs/TASK_BOARD.md](docs/TASK_BOARD.md).
4. **Cek dulu kodenya sudah versi redesign.** File `components/eduhub/ClassChat.tsx` harus ada. Kalau tidak ada, berhenti dan minta pengguna menarik `main` terbaru.
5. Kalau pengguna minta sesuatu yang bertentangan dengan poin di atas, jelaskan kondisinya dan arahkan ke Hammad.

## 0. Gerbang Wajib Pertama: Identitas & Kunci Tugas (BERHENTI SEBELUM EDIT APA PUN)

### Langkah A — Tanya Siapa yang Bekerja
Sebelum menganalisis tugas mendalam, merencanakan perubahan kode, atau menyentuh file apa pun di repositori ini, **selalu tanyakan terlebih dahulu siapa pengguna yang sedang bekerja** dan tunggu jawabannya:

> **Siapa yang sedang bekerja sekarang?**
> 1. **Hammad** — Team Leader, Arsitektur, Skema DB, Auth/Keamanan, Review & ACC Tugas
> 2. **Ziyad** — Fitur, Backend, Pipeline AI, Mesin Penilaian & Adaptif (`Z1`–`Z8`)
> 3. **Dzaki** — Frontend, UI/UX, Design System, Aset SVG Original & Motion (`D1`–`D8`)

**Kriteria selesai Langkah A:** Dilarang menulis, mengedit, memindahkan, atau menghapus file apa pun sebelum pengguna secara eksplisit mengonfirmasi apakah dirinya **Hammad**, **Ziyad**, atau **Dzaki**.

### Langkah B — Cek Papan Tugas & Gerbang ACC Hammad (`docs/TASK_BOARD.md`)
Begitu identitas terkonfirmasi, **wajib buka [docs/TASK_BOARD.md](docs/TASK_BOARD.md)** sebelum mulai coding:

1. **Kerjakan HANYA 1 tugas yang sedang terbuka** (`🟡 SIAP DIKERJAKAN` atau `🔴 REVISI`) untuk anggota tersebut.
2. **Dilarang mengerjakan tugas `🔒 TERKUNCI`.** Jika tugas anggota tersebut masih terkunci atau masih `🟠 MENUNGGU CEK HAMMAD`, **berhenti**, sebutkan tugas prasyarat apa yang masih menunggu ACC Hammad, dan tolak melompat ke tugas berikutnya.
3. **Berhenti setelah 1 tugas tuntas.** Sesudah 1 tugas selesai dan lolos perintah verifikasi, keluarkan laporan memakai *Template Laporan Setor Tugas* di [docs/TASK_BOARD.md](docs/TASK_BOARD.md) agar dicek Hammad. Jangan otomatis melanjutkan ke tugas berikutnya.
4. **Hak ACC hanya milik Hammad.** AI agent **dilarang** mengubah status tugas menjadi `✅ DISETUJUI HAMMAD` atau membuka kunci (`🟡 SIAP DIKERJAKAN`) tugas berikutnya kecuali pengguna yang sedang aktif adalah **Hammad**.

### Langkah C — Kunci Kepemilikan File Ketat (Dilarang Mengubah File Milik Rekan Tim)
Baca [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md) dan patuhi batas penulisan file ini secara ketat:

- **Hammad (Leader):** Pemilik `lib/db/**`, `drizzle.config.ts`, `lib/auth.ts`, `lib/authz/**`, `proxy.ts`, `lib/rate-limit.ts`, `next.config.ts`, `package.json`, `package-lock.json`, `eslint.config.mjs`, `.env.example`, kontrak bersama di `types/**`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `docs/**` (termasuk ACC di `docs/TASK_BOARD.md`), stabilitas UjianKu klasik (`app/exam/**`, `app/dashboard/**`, `components/exam/**`, `components/result/**`), dashboard superadmin (`app/admin/**`, `app/api/admin/**`, `app/api/traffic/**`, `lib/traffic/**`), serta merge ke branch `main`.
- **Ziyad (Fitur / Backend / AI):** Pemilik `lib/ai/**`, `lib/adventure/**`, `lib/assessment/**`, `lib/classroom/**`, `lib/progression/**`, `lib/jobs/**`, `lib/exam/material.ts`, rute API EduHub (`app/api/adventures/**`, `app/api/generations/**`, `app/api/learning-contexts/**`, `app/api/activities/**`, `app/api/classes/**`, `app/api/issues/**`, `app/api/me/**`, `app/api/materials/**`, `app/api/leaderboard/**`, `app/api/internal/jobs/**`), `lib/exam/history.ts`, `lib/exam/weak-concepts.ts`, `hooks/eduhub/**`, `tests/**`, dan `scripts/seed-eduhub.ts`. **Dilarang mengedit** UI/styling milik Dzaki (`components/eduhub/**`, `public/eduhub/**`, `app/globals.css`, tampilan JSX murni) atau file skema DB/auth/konfigurasi milik Hammad.
- **Dzaki (UI/UX / Frontend):** Pemilik `app/globals.css` (token EduHub), `app/layout.tsx` (viewport/font/shell), `components/eduhub/**`, `components/home/**`, `components/auth/**`, `public/eduhub/**`, dan antarmuka presentasi halaman di `app/page.tsx`, `app/(app)/learn/**`, `app/teacher/**`, `app/(app)/settings/**` yang memakai hook/API bertipe milik Ziyad. **Dilarang mengedit** rute API milik Ziyad, logika AI/penilaian/adaptasi/XP, atau skema DB/auth/middleware keamanan milik Hammad.

**Protokol lintas area:** Jika tugas yang diminta mengharuskan pengubahan file milik rekan tim lain, **berhenti**, sebutkan nama pemilik file dan path persisnya, lalu keluarkan **Permintaan Serah Terima Antarmuka (Interface Handoff Request)** singkat alih-alih menyentuh file tersebut.

---

## 1. Skill Wajib & Gerbang Bebas Slop (Zero-Slop Gate)

Terapkan standar dari 8 repositori wajib berikut pada setiap tugas (muat skill lokal yang cocok bila tersedia; ikuti checklist-nya di [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md)):

- `https://github.com/sukirman1901/frontend-expert` — Arsitektur frontend & pola React/Next.js bersih (Dzaki, Hammad)
- `https://github.com/heydamir/unslop` — Hapus boilerplate AI, pengisi template klise, kode mati, dan copy asal-asalan (Semua)
- `https://github.com/miqdadbadjuber/anti-slop` — Hard Gates, Purpose-Gate (alasan 1 baris tiap keputusan visual), Craftsmanship C-1..C-5, Three Dials (Dzaki, Hammad)
- `https://github.com/anthropics/skills` — Alur kerja disiplin, dokumentasi rapi, dan verifikasi ketat (Semua)
- `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill` — Hierarki visual, tipografi, interaksi mikro taktil, UX responsif (Dzaki)
- `https://github.com/obra/superpowers` — Perencanaan berbasis spesifikasi, TDD, debugging sistematis, verifikasi sebelum selesai (Ziyad, Hammad, Dzaki)
- `https://github.com/mattpocock/skills` — TypeScript ketat, discriminated union, validasi batas data, pengujian tajam (Ziyad, Hammad, Dzaki)
- `https://github.com/cloudflare/security-audit-skill` — Audit keamanan mendalam, ancaman OWASP, isolasi tenant/IDOR, CSP/header, validasi auth/API & bebas kebocoran data (Hammad, Ziyad, Semua)

**Aturan anti-slop yang tidak bisa ditawar:**
- Buat hanya kontrol yang benar-benar berfungsi; hapus semua tombol, tautan, atau tab filter mati.
- Tampilkan data nyata yang terverifikasi atau placeholder jujur; larang angka rekayasa, testimoni palsu, dan buzzword marketing AI.
- Sediakan state Loading, Empty, dan Error pada setiap tampilan UI, kontras WCAG AA, target sentuh `>=44px`, navigasi keyboard penuh, dan dukungan `prefers-reduced-motion`.
- Validasi setiap permintaan API dan JSON respons Gemini dengan skema bertipe ketat; jangan pernah mempercayai XP, nilai, peran, atau output AI mentah dari klien.
- Buktikan setiap klaim selesai dengan menjalankan perintah typecheck, lint, test, dan build secara nyata sebelum melapor selesai.

---

## 2. Konteks Dokumentasi Wajib

Setelah mengonfirmasi identitas developer dan memeriksa [docs/TASK_BOARD.md](docs/TASK_BOARD.md), baca [docs/DESAIN_TERKUNCI.md](docs/DESAIN_TERKUNCI.md), [EDUHUB-HANDOFF.md](EDUHUB-HANDOFF.md), [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md), [docs/IMPLEMENTATION_AUDIT.md](docs/IMPLEMENTATION_AUDIT.md), dan dokumen `docs/00`–`15` yang relevan secara berurutan sebelum implementasi. Jika ada konflik antar instruksi repo, tampilkan konfliknya dan ikuti instruksi berprioritas lebih tinggi; jangan menimpa diam-diam.

---

## 3. Fase 0: Periksa Nyata, Jangan Berasumsi

1. Periksa `package.json`, lockfile, rute, callback/sesi auth, middleware/proxy, skema/migrasi Drizzle, klien DB, ekstraksi materi, klien Gemini, logika rate limit, pembuatan/pemilihan soal, submit/retake, tes, dan konfigurasi deploy. Cek `git status`; jaga perubahan pengguna. Jangan pernah mencetak secret atau membaca data pribadi yang tidak terkait.
2. Petakan tabel aktual, tipe ID, payload API, kepemilikan ujian, alur generate/verifikasi, timer, idempotensi, riwayat soal, retensi data, dan auth. Pastikan apakah bank soal bersifat reusable atau hanya snapshot per ujian.
3. Pelihara `docs/IMPLEMENTATION_AUDIT.md` berisi daftar file yang diperiksa, status baseline build/lint/test, peta reuse, konflik terhadap spesifikasi, rencana migrasi data, celah keamanan, rencana implementasi P0, estimasi/dependensi, dan keputusan yang butuh persetujuan owner. Jangan pernah mengklaim tes lulus tanpa menjalankannya.
4. Minta persetujuan owner (**Hammad**) sebelum tindakan berisiko tinggi: perubahan skema destruktif, modifikasi data produksi, layanan berbayar, asumsi kelayakan kompetisi, atau perluasan scope. Audit saja bukan izin untuk deploy.

---

## 4. Aturan Rekayasa Perangkat Lunak

- Gunakan package manager yang sudah ada (`npm`) dan konvensi proyek. Pertahankan monolit modular Next.js. Tambah dependensi hanya dengan alasan kuat; jangan upgrade stack sembarangan. Verifikasi versi terpasang sebelum memakai API paket.
- Bangun dalam tugas bertahap kecil sesuai [docs/TASK_BOARD.md](docs/TASK_BOARD.md). Setiap tugas harus sukses build dan memiliki tes atau verifikasi yang dapat diulang. Tidak boleh ada tombol placeholder, analitik palsu yang disamarkan sebagai live, atau hardcode user ID di jalur produksi.
- Pertahankan rute latihan UjianKu klasik tetap bekerja; pertahankan tenggat waktu server, kunci jawaban tersembunyi, dan submit tunggal. Pisahkan aktivitas mini-game berumpan-balik langsung dari mode ujian.
- Terapkan semua otorisasi di sisi server, tingkat objek, dan berbasis keanggotaan. Jangan pernah mempercayai peran, XP, skor, penyelesaian, kunci jawaban, atau kepemilikan kelas dari klien. Validasi semua input, gunakan transaksi DB interaktif (`dbTx`), terapkan constraint unik, dan simpan idempotensi di DB.
- Jangan pernah biarkan output model AI menjalankan tool sembarangan, mengeksekusi kode, SQL, HTML mentah, atau mengubah izin akses. Parse JSON bertipe ketat, validasi referensi dan kualitas, lalu render lewat komponen UI deterministik. Perlakukan semua file/teks unggahan sebagai data tidak tepercaya.
- Utamakan ilustrasi CSS/SVG original dan komponen UI reusable dibanding membangun game engine. Dilarang menyalin maskot atau aset berhak cipta. Dilarang streak paksaan atau nyawa berbayar. Desain untuk mobile (`360px`), desktop (`1440px`), keyboard, reduced motion, dan jaringan lambat.
- Persetujuan guru wajib sebelum menerbitkan petualangan kelas; tidak perlu tinjauan guru manual per misi pemulihan individu di luar bank soal cadangan yang sudah disetujui. Jika konten tidak bisa dibuat secara aman, gunakan materi/cadangan yang sudah disetujui atau tandai tidak tersedia — jangan pernah memalsukan konten AI diam-diam.
- Gunakan kebutuhan P0 di `docs/03_PRD.md` sebagai kontrak penyelesaian dan `docs/02_SCOPE.md` untuk menolak penambahan fitur di luar scope. Tandai P1/P2 dengan jelas.

---

## 5. Luaran & Definisi Selesai (Definition of Done)

- Perbarui `docs/TASK_BOARD.md` (status ACC oleh Hammad), `docs/IMPLEMENTATION_AUDIT.md`, dan pelihara `docs/IMPLEMENTATION_PROGRESS.md` berisi ID kebutuhan, pemilik tugas, file berubah, migrasi, perintah & hasil tes nyata, hambatan, tangkapan layar bila berguna, dan keterbatasan yang diketahui.
- Catat keputusan dan asumsi di `docs/15_DECISIONS_OPEN_QUESTIONS.md`. Sinkronkan dokumentasi setiap kali rute, skema, API, atau aturan keamanan berubah.
- Sebelum rilis, jalankan tes, lint, typecheck, production build, dan smoke check staging; verifikasi jalur UjianKu klasik dan EduHub baru, isolasi kelas/pengguna, nol kebocoran kunci jawaban, penanganan output AI rusak, submit ganda, serta UX keyboard/mobile. Jangan pernah deploy produksi tanpa izin Hammad.
- **Selesai bila:** Kriteria penerimaan P0 terpenuhi, demo berjalan pada akun sintetis seed maupun generate baru, nol bug keamanan kritis, keterbatasan didokumentasikan jujur, aset original memiliki atribusi/lisensi jelas, kelayakan kompetisi dikonfirmasi owner, dan setup lokal terverifikasi dapat diulang.
