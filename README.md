# EduHub

**Buka bukunya, masuk ke dunianya.** EduHub mengubah catatan sekolah jadi petualangan belajar: peta, pelajaran singkat, latihan yang langsung dijelaskan, dan misi pemulihan untuk topik yang masih goyah.

[Buka EduHub](https://eduhub.hammad.studio) · Bisa dicoba tanpa akun · Bahasa Indonesia dan Inggris

![Halaman depan EduHub berbentuk buku pop-up](docs/demo/01-landing-laptop.webp)

Karya untuk Web Design and Development Competition, IDN International Festival 2026.

## Daftar isi

- [Masalah dan solusi](#masalah-dan-solusi)
- [Fitur](#fitur)
- [Tampilan](#tampilan)
- [Cara mencoba](#cara-mencoba)
- [Teknologi](#teknologi)
- [Arsitektur](#arsitektur)
- [Menjalankan di komputer sendiri](#menjalankan-di-komputer-sendiri)
- [Struktur folder](#struktur-folder)
- [Pengujian](#pengujian)
- [Keamanan dan privasi](#keamanan-dan-privasi)
- [Batasan saat ini](#batasan-saat-ini)
- [Asal kode dan penggunaan AI](#asal-kode-dan-penggunaan-ai)
- [Tim dan dokumentasi](#tim-dan-dokumentasi)

## Masalah dan solusi

| Masalah | Jawaban EduHub |
|---|---|
| Catatan dan slide pasif, jadi sulit mulai belajar | Materi disusun jadi pulau berisi pos singkat |
| Nilai akhir tidak memberi tahu apa yang harus diulang | Setiap jawaban jadi bukti per topik, lalu muncul misi dengan soal baru |
| Menyiapkan aktivitas interaktif menyita waktu guru | AI menyusun draf, guru meninjau, lalu membagikannya ke kelas |

## Fitur

**Untuk siswa**

- Bikin petualangan dari PDF, DOCX, PPTX (maksimal 10 MB), topik, atau 486 bab kurikulum SD sampai SMA
- Soal pilihan ganda, benar atau salah, dan menjodohkan, lengkap dengan penjelasan dan sumbernya
- Misi pemulihan kalau ketepatan suatu topik di bawah 60% setelah minimal tiga soal
- Latihan ujian dengan batas waktu, esai, pembahasan, dan riwayat nilai
- Coba tanpa akun; progres dipindahkan setelah login
- XP, medali, dan peringkat mingguan yang bisa dimatikan

**Untuk guru**

- Kelas dengan kode gabung dan grup chat yang diawasi
- Tinjau soal, kunci, dan sumber sebelum petualangan dibagikan
- Progres tiap murid dan ketepatan per topik, tanpa rekap manual

**Untuk pengelola**

- Dashboard satu layar untuk pengunjung, murid aktif, ujian, dan laporan chat

## Tampilan

Semua gambar diambil dari aplikasi memakai akun dan data contoh.

| | Laptop | HP |
|---|---|---|
| **Halaman depan** | ![Halaman depan di laptop](docs/demo/01-landing-laptop.webp) | ![Halaman depan di HP](docs/demo/01-landing-hp.webp) |
| **Peta petualangan** | ![Peta di laptop](docs/demo/06-peta-petualangan-laptop.webp) | ![Peta di HP](docs/demo/06-peta-petualangan-hp.webp) |
| **Latihan** | ![Latihan di laptop](docs/demo/07-latihan-aktivitas-laptop.webp) | ![Latihan di HP](docs/demo/07-latihan-aktivitas-hp.webp) |
| **Progres kelas** | ![Progres kelas di laptop](docs/demo/09-progres-kelas-guru-laptop.webp) | ![Progres kelas di HP](docs/demo/09-progres-kelas-guru-hp.webp) |
| **Latihan ujian** | ![Latihan ujian di laptop](docs/demo/12-latihan-ujian-laptop.webp) | ![Latihan ujian di HP](docs/demo/12-latihan-ujian-hp.webp) |

Layar lainnya ada di [docs/demo](docs/demo).

## Cara mencoba

1. Buka [eduhub.hammad.studio](https://eduhub.hammad.studio), lalu tekan **Mulai petualangan**.
2. Pilih jenjang dan kelas. Petualangan siap pakai tersedia untuk kelas 4 sampai 10.
3. Kerjakan latihan. Jawab beberapa soal dengan salah untuk melihat misi pemulihan.
4. Buka juga dari HP, atau ganti ke bahasa Inggris.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Web | Next.js 16 (App Router), React 19, TypeScript strict |
| Tampilan | Tailwind CSS 4, komponen kertas sendiri, Three.js untuk buku di halaman depan |
| Database | PostgreSQL (Neon), Drizzle ORM |
| Login | NextAuth v5, Google dan email |
| AI | Google Gemini dengan keluaran berskema dan validasi Zod |
| File | UploadThing, unpdf, JSZip |
| Hosting | Vercel, region Singapura |

## Arsitektur

```mermaid
flowchart TD
  U["Browser siswa, guru, pengelola"] --> N["Next.js: halaman dan API"]
  N --> Z["Cek sesi, hak akses, dan batas permintaan"]
  Z --> A["Petualangan, kelas, dan progres"]
  Z --> E["Latihan ujian"]
  A --> D[("PostgreSQL")]
  E --> D
  A --> J["Antrean pembuatan bertahap"]
  J --> G["Gemini"]
  G --> V["Validasi skema dan pemeriksaan kunci"]
  V --> D
```

Prinsip yang dijaga:

- Jawaban dinilai di server. Kunci tidak dikirim ke browser sebelum jawaban diperiksa.
- Saran misi memakai aturan tetap, bukan tebakan AI. Lihat `lib/progression/evidence.ts`.
- Isi yang sudah dibagikan ke kelas dikunci versinya.

## Menjalankan di komputer sendiri

Butuh Node.js 22 atau 24 dan database PostgreSQL dari Neon.

```bash
git clone https://github.com/hmad28/eduhub.git
cd eduhub
npm install
cp .env.example .env.local   # lalu isi nilainya
npx drizzle-kit migrate
npm run dev
```

Buka `http://localhost:3000`. Penjelasan tiap variabel ada di [.env.example](.env.example). Jangan pernah commit `.env.local`.

## Struktur folder

```text
app/                  halaman dan API
components/
  home/               halaman depan dan adegan 3D
  kertas/             komponen visual buku pop-up
  eduhub/             layar siswa, guru, dan pengelola
  exam/               soal dan pembahasan ujian
lib/
  adventure/          skema dan pembuatan petualangan
  ai/                 alur AI dan pemeriksaan hasilnya
  assessment/         sesi dan penilaian di server
  progression/        XP, bukti per topik, dan peringkat
  classroom/          kelas, undangan, dan chat
  guest/              mode coba tanpa akun
  i18n/               terjemahan
  db/                 skema dan migrasi
data/                 daftar bab kurikulum
tests/                tes otomatis
docs/                 dokumentasi produk dan teknis
```

## Pengujian

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Hasil per 30 Desember 2026:

| Pemeriksaan | Hasil |
|---|---|
| Tes otomatis | 126 lulus, 0 gagal |
| Typecheck, lint, dan build | Lulus |
| 21 halaman di Chromium, Firefox, dan WebKit, ukuran laptop dan HP | Terbuka semua, tanpa geser ke samping |
| Aksesibilitas 42 layar dengan axe-core, WCAG 2.1 A dan AA | 0 pelanggaran terdeteksi |

Uji mutu hasil AI dengan 11 materi dicatat di [docs/Z7_AI_EVAL_REPORT.md](docs/Z7_AI_EVAL_REPORT.md).

## Keamanan dan privasi

- Hak akses dicek ulang di server pada setiap permintaan.
- Materi pribadi siswa tidak otomatis terlihat oleh guru.
- Chat hanya ada di grup kelas bersama guru, tanpa pesan pribadi atau kirim file. Pesan biasa disimpan 90 hari.
- Rahasia aplikasi disimpan di pengaturan hosting, bukan di repository.

Rinciannya ada di [docs/11_SECURITY_PRIVACY.md](docs/11_SECURITY_PRIVACY.md).

## Batasan saat ini

- Hasil AI bisa keliru. Tinjauan guru wajib sebelum petualangan dibagikan ke kelas, dan siswa bisa melaporkan soal.
- Penyedia AI perlu ditinjau ulang sebelum peluncuran umum untuk pengguna di bawah 18 tahun.
- Belum ada uji coba terukur bersama siswa dan guru, atau pengujian menyeluruh di HP fisik.
- Misi harian dan target medali berikutnya belum ditampilkan.
- Judul bab kurikulum tetap berbahasa Indonesia di mode Inggris.

## Asal kode dan penggunaan AI

Sebelum EduHub, Hammad membuat [UjianKu](https://github.com/rainox28/ujianku), prototipe pribadi untuk membantu adiknya berlatih soal. Login awal, bank soal, daftar kurikulum, dan mesin penilaian ujiannya dipakai lagi di fitur Latihan ujian. Petualangan, misi pemulihan, kelas, studio guru, mode tamu, dua bahasa, dan tampilan buku pop-up dibuat untuk EduHub.

Ide, konsep, dan keputusan akhir berasal dari tim. Asisten AI, termasuk Claude, membantu desain, kode, pengujian, terjemahan, dan dokumentasi. Di dalam produk, Google Gemini menyusun pelajaran dan soal serta menilai esai.

## Tim dan dokumentasi

| Anggota | Fokus |
|---|---|
| Hammad | Ketua: arsitektur, database, keamanan, dan peninjauan |
| Ziyad | Backend, alur AI, penilaian, dan pengujian |
| Dzaki | Tampilan, aksesibilitas, dan gerak |

- [Konsep produk](docs/00_PRODUCT_CONCEPT.md), [arsitektur](docs/08_ARCHITECTURE.md), [database](docs/09_DATABASE.md), dan [kontrak API](docs/10_API_CONTRACTS.md)
- [Aturan kerja tim](docs/TEAM_WORKFLOW.md), [papan tugas](docs/TASK_BOARD.md), dan [aturan AI agent](AGENTS.md)
