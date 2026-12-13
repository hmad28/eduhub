# 08 — Arsitektur Teknis & Stack

## Kondisi Awal (Berdasarkan README UjianKu — Lihat Audit Aktual di `IMPLEMENTATION_AUDIT.md`)

Next.js 16 App Router, React 19, Tailwind 4, NextAuth v5 (Google/email-password, JWT), Drizzle ORM/Neon PostgreSQL, Gemini `gemini-2.5-flash`. Node.js 20+ (terverifikasi lokal Node 24). Rute API `/api/generate-questions`, `/api/exams/[id]/submit`, retake/upload/results/auth; `lib/exam/`, `lib/db/`, `lib/rate-limit.ts`. Ekstraksi materi PDF/DOCX/PPTX <=10MB tanpa menyimpan file asli. Tenggat server, kunci tersembunyi, penilaian server, finalisasi tunggal. Seluruh detail aktual telah diverifikasi pada `docs/IMPLEMENTATION_AUDIT.md`.

## Arsitektur Target (TO-BE)

```mermaid
flowchart TD
  A["Browser Siswa dan Guru"] --> B["UI Next.js App Router"]
  B --> C["Route Handlers dan Server Actions"]
  C --> D["Auth + Otorisasi + Validasi"]
  D --> E["Layanan Petualangan dan Kelas"]
  D --> F["Adapter Penilaian UjianKu"]
  E --> G["Drizzle / Neon PostgreSQL"]
  F --> G
  E --> H["Tabel generation_jobs Persisten"]
  H --> I["Bounded Worker atau Job Runner Terjadwal"]
  I --> J["Generate Terstruktur Gemini"]
  I --> K["Validasi Skema dan Kualitas"]
  K --> G
```

Pertahankan arsitektur **monolit modular**. Tidak ada Redis, WebSocket server terpisah, Express, microservice, RAG vector DB, atau mesin workflow eksternal di P0 kecuali audit membuktikan mutlak perlu. Tanpa server game terpisah. Klien merender komponen deterministik; proses generate dan kueri sensitif hanya berjalan di server. Gunakan Server Components untuk bacaan terotorisasi bila cocok dan Client Components untuk peta/player interaktif. Jangan men-cache data terautentikasi secara global; pastikan kunci berbasis pengguna/tenant atau `no-store`.

| Lapisan | Pilihan usulan | Alasan |
|---|---|---|
| Web | Next.js / React / TypeScript eksisting | Reuse penuh & UI responsif |
| Styling | Tailwind 4, komponen eksisting, primitif aksesibel kustom | Sistem visual original |
| Animasi | CSS/SVG utama; Framer Motion yang sudah terpasang | Kompleksitas rendah |
| Autentikasi | Auth.js / NextAuth eksisting | Tambah cek kapabilitas & keanggotaan di DB |
| Database | Neon PostgreSQL + Drizzle | Konsistensi & job persisten |
| Validasi | Zod (`zod`) | Validasi input/output AI & API ketat |
| AI | Adapter Gemini terstruktur | Reuse integrasi penyedia |
| Aset | SVG/CSS statis original, font berlisensi | Tanpa game engine |
| Pengujian | `node --test` eksisting; Playwright opsional untuk E2E | Unit/integrasi/E2E |
| Hosting | Deployment kompatibel Vercel bila terverifikasi | Hindari infrastruktur baru di P0 |

### Usulan Struktur Modul (Sesuaikan dengan Repo Aktual)

```text
app/
  (public)/                    # landing bila sesuai
  learn/                       # tampilan siswa mandiri & kelas
  teacher/                     # studio guru & kelas
  api/adventures/              # generate, revisi, aktivasi
  api/generations/             # status/retry/cancel job
  api/activities/              # sesi/mulai/submit
  api/classes/                 # keanggotaan, publikasi, progres
  api/internal/jobs/           # endpoint runner terautentikasi
  exam/                        # pertahankan rute klasik
lib/
  adventure/                   # skema, graf DAG, layanan
  assessment/                  # adapter ke lib/exam, penilaian mini-game
  classroom/                   # keanggotaan & publikasi
  progression/                 # bukti topik, rekomendasi, logika hadiah
  ai/                          # adapter penyedia, versi prompt, pipeline
  jobs/                        # lease, transisi status, retry
  authz/                       # kebijakan akses tingkat objek
  db/                          # Drizzle, Pool transaksional & migrasi
components/eduhub/             # primitif visual, peta/player/studio
public/eduhub/                 # aset SVG original
```

## Desain Job Generate Persisten

Tabel job persisten di DB menyimpan status `queued`/`running`/`validating`/`ready`/`failed`/`cancelled`, tahap (`stage`), `lease_token`, `lease_until`, heartbeat, jumlah percobaan (`attempts`), `next_run_at`, `request_key` idempoten, serta kode error aman. Klaim job jatuh tempo secara atomik memakai update kondisional / row lock (`FOR UPDATE SKIP LOCKED`) dengan driver DB yang mendukung transaksi interaktif. **Catatan audit:** `lib/db/index.ts` saat ini memakai `neon-http` (tidak mendukung transaksi interaktif), sehingga EduHub menambahkan klien `drizzle-orm/neon-serverless` `Pool` (`dbTx`).

**Kendala Serverless:** Durasi eksekusi request/worker dan jadwal cron bergantung pada paket hosting aktual; wajib diverifikasi bersama owner (`Q04`). Jangan pernah menjalankan promise *fire-and-forget* setelah respons dikembalikan. Desain utama: job disimpan di DB dan diproses lewat runner terjadwal/terautentikasi di mana tiap pemanggilan dibatasi satu tahap; simpan state perantara dan token lease; retry aman. Jika hosting belum mendukung cron menit-an, sediakan eksekusi bertahap terautentikasi (*bounded stage runner*) sambil tetap menyimpan state job di DB dan mencegah duplikasi; jangan berpura-pura ada background worker jika tidak ada.

Panggilan jaringan AI wajib berjalan **di luar** transaksi DB; saat commit, verifikasi `lease_token` dan `stage` yang diharapkan. Transisi `ready` dan penyimpanan draft harus atomik. Lease kedaluwarsa dapat diambil ulang hingga batas percobaan maksimal. Pembatalan kooperatif diperiksa sebelum tahap berikutnya; pengguna melihat `cancelled` dan hasil usang tidak pernah diterbitkan. Cegah badai retry dengan backoff dan batas global.

## Adapter Mesin Penilaian (*Assessment Adapter*)

Rute lama mempertahankan kontraknya. Ekstrak fungsi generate/verifikasi bersama hanya sesudah tes baseline ada. Untuk mini-game, buat `activity_sessions` terpisah dengan referensi item permanen, umpan balik langsung, dan penilaian khusus. Untuk Tantangan Akhir, tautkan konteks perjalanan ke percobaan ujian lewat adapter dengan snapshot soal terverifikasi, otorisasi, dan penyembunyian kunci. **Catatan audit:** `lib/exam/grading.ts` saat ini mengunci bobot 70% PG + 30% Essay walau essay kosong — adapter wajib menyediakan jalur factory soal tetap & bobot 100% PG saat 0 essay tanpa memotong timer/keamanan. Hindari essay berpenilaian AI di tantangan kelas P0; nol nilai resmi AI tanpa tinjauan guru.

## Deployment & Konfigurasi

Pertahankan nama variabel env lama (`DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, variabel Google OAuth, `GEMINI_API_KEY_1..3`). Usulan variabel baru (server-only): `JOB_RUNNER_SECRET` (autentikasi runner), `EDUHUB_GENERATION_ENABLED`, `EDUHUB_TEACHER_MODE_ENABLED`, batas kuota per-user/global, dan override model. Lengkapi `.env.example` hanya dengan placeholder kosong dan validasi saat startup; jangan pernah menaruh secret di env publik klien. Pisahkan database dan callback OAuth antara development, staging, dan produksi. Lingkungan preview dilarang menyentuh DB produksi. Jalankan migrasi aditif sekali lewat langkah deploy resmi, bukan di setiap request. Feature flag memungkinkan mematikan fitur baru seketika sambil menjaga UjianKu klasik tetap hidup. Pantau status, kode error, dan estimasi biaya; tanpa isi materi/kunci di log.

## Performa dan Biaya

Batasi panjang sumber dan respons, manfaatkan artefak ter-cache dalam lingkup pemilik, muat ilustrasi secara hemat (*lazy-load*), gunakan paginasi pada riwayat dan daftar siswa, gabungkan kueri agregasi untuk menghindari N+1. Pasang indeks pada status/waktu jatuh tempo job, keanggotaan kelas, dan kunci konteks. Gunakan SVG statis ringan tanpa bundle 3D berat. Catat angka latensi nyata di staging; tidak ada janji SLA global. Rancang siap dwibahasa dengan prioritas utama Bahasa Indonesia.
