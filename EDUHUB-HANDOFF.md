# EduHub — Dokumen Serah Terima Pengembangan (Handoff)

**Status:** Usulan spesifikasi MVP · v1.0 · Desember 2026

**Produk:** EduHub — Setiap pelajaran adalah petualangan baru.

EduHub mengembangkan proyek UjianKu yang sudah ada menjadi platform belajar berbasis petualangan berbantuan AI dengan lapisan kelas yang ringan. Kemampuan unggulannya adalah *Dynamic Adventure Engine*: mengubah materi belajar menjadi perjalanan interaktif terstruktur, lalu memakai bukti penilaian untuk merekomendasikan misi pemulihan yang tepat sasaran. Guru dapat menerbitkan perjalanan yang sama ke kelas tanpa harus merancang game satu per satu secara manual. Mode belajar mandiri tetap tersedia tanpa perlu sekolah atau institusi.

## Baca sesuai urutan ini (wajib bagi agent & developer)

| File | Wewenang / tujuan |
|---|---|
| [AGENTS.md](AGENTS.md) | Instruksi agent, gerbang identitas tim, proses audit-first, batasan & gerbang rilis |
| [docs/DESAIN_TERKUNCI.md](docs/DESAIN_TERKUNCI.md) | Tampilan final yang dikunci Hammad, gambar tiap layar, dan aturan perubahannya |
| [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md) | Pembagian tim 3 orang, batas file ketat, standar anti-slop & alur PR |
| [00_PRODUCT_CONCEPT](docs/00_PRODUCT_CONCEPT.md) | Visi, posisi produk, mekanik inti, dan diferensiasi |
| [01_PROBLEM_VALIDATION](docs/01_PROBLEM_VALIDATION.md) | Hipotesis masalah, riset pengguna, dan ukuran dampak |
| [02_SCOPE](docs/02_SCOPE.md) | Prioritas P0/P1/P2, pengecualian scope, dan gerbang rilis |
| [03_PRD](docs/03_PRD.md) | Kebutuhan fungsional, user story, dan kriteria penerimaan |
| [04_UX_FLOWS](docs/04_UX_FLOWS.md) | Alur perjalanan, rute, spesifikasi layar, state, dan navigasi |
| [05_DESIGN_SYSTEM](docs/05_DESIGN_SYSTEM.md) | Identitas visual, token UI, komponen, dan aksesibilitas |
| [06_GAMIFICATION](docs/06_GAMIFICATION.md) | XP, progres, misi, dan keterlibatan belajar yang sehat |
| [07_AI_ADAPTIVE_ENGINE](docs/07_AI_ADAPTIVE_ENGINE.md) | Kontrak AI, pembuatan konten, validasi, dan adaptasi |
| [08_ARCHITECTURE](docs/08_ARCHITECTURE.md) | Stack, modul, job persisten, deployment, dan strategi reuse |
| [09_DATABASE](docs/09_DATABASE.md) | Skema logis, kepemilikan, indeks, dan rencana migrasi |
| [10_API_CONTRACTS](docs/10_API_CONTRACTS.md) | Usulan kontrak API, otorisasi, dan standar error |
| [11_SECURITY_PRIVACY](docs/11_SECURITY_PRIVACY.md) | Model ancaman, kontrol keamanan, dan privasi pelajar/anak |
| [12_TESTING_RELEASE](docs/12_TESTING_RELEASE.md) | Rencana uji, observabilitas, rilis, dan rollback |
| [13_ROADMAP_COMPETITION](docs/13_ROADMAP_COMPETITION.md) | Urutan pengembangan, skrip demo, dan bukti penjurian |
| [14_CONTENT_DEMO](docs/14_CONTENT_DEMO.md) | Contoh dunia belajar original, gameplay, dan fixture demo |
| [15_DECISIONS_OPEN_QUESTIONS](docs/15_DECISIONS_OPEN_QUESTIONS.md) | Keputusan, asumsi, dan pertanyaan yang belum diputuskan |

## Pemasangan di proyek yang sudah ada

Salin `AGENTS.md` dan folder `docs/` ke repositori UjianKu, dengan menggabungkan (bukan menimpa buta) instruksi agent yang ada. Simpan dokumen ini sebagai `EDUHUB-HANDOFF.md` bila repositori sudah memiliki `README.md`. Kode dan migrasi yang ada adalah sumber kebenaran kondisi saat ini (AS-IS); dokumen ini mendefinisikan target kondisi yang diinginkan (TO-BE). Developer wajib mengaudit repositori terlebih dahulu dan melaporkan konflik sebelum mengubah kontrak data atau autentikasi. Tidak ada kode sumber atau database aktual yang diaudit saat paket spesifikasi awal disusun.

## Prinsip yang tidak bisa ditawar

- Pengalaman siswa terasa seperti petualangan belajar, bukan aplikasi ERP. Guru memakai studio yang sederhana dan tenang.
- Manfaatkan kembali mesin ujian, ekstraksi materi, dan autentikasi UjianKu di bagian yang aman. Tidak ada rewrite atau migrasi destruktif secara default.
- Dunia yang dihasilkan AI adalah konten terstruktur yang dirender oleh komponen UI deterministik, bukan kode atau HTML mentah buatan AI.
- Latihan bersifat rendah risiko; jawaban salah tidak pernah mengunci proses belajar. XP bukan nilai akademik. Latihan pribadi tetap pribadi.
- Perjalanan kelas wajib ditinjau dan diterbitkan secara eksplisit oleh guru. AI tidak menentukan nilai rapor/akademik resmi pada MVP.
- Ruang lingkup P0 sengaja dibuat ramping: satu pengalaman end-to-end yang benar-benar bekerja, tampil sangat rapi, dan menunjukkan adaptasi nyata.
- Aturan kompetisi, termasuk izin penggunaan ulang proyek sebelumnya dan deklarasi AI, wajib dikonfirmasi ke panitia sebelum pengumpulan. Tidak ada tanggal atau kelayakan kompetisi yang diasumsikan di sini.
