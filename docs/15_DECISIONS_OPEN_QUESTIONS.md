# 15 — Keputusan, Asumsi & Pertanyaan Terbuka

Dokumen ini melacak seluruh keputusan arsitektur (`D01`–`D10`), pertanyaan terbuka untuk owner (**Hammad**), serta catatan perubahan bila audit atau implementasi menemukan konflik. Jangan menyajikan asumsi sebagai fakta terverifikasi.

## Keputusan Dasar yang Dipertahankan (Kecuali Audit Menemukan Konflik)

| ID | Keputusan | Alasan |
|---|---|---|
| D01 | EduHub = petualangan belajar ceria + Teacher Studio ringan | Mengutamakan pengalaman seru bergaya Duolingo yang original, bukan ERP/LMS besar |
| D02 | Pakai ulang kode UjianKu lewat adapter; pertahankan latihan klasik | Mengurangi risiko rewrite, memanfaatkan fondasi yang sudah berjalan |
| D03 | Dynamic Adventure Engine + pemulihan adaptif adalah fitur unggulan | Inovasi end-to-end yang jelas dan mudah dibuktikan saat demo |
| D04 | P0 fokus pada pelajar mandiri + publikasi/tinjauan kelas, tanpa ERP sekolah | Meminimalkan beban guru dan menjaga scope ramping |
| D05 | Pemulihan kelas memakai kumpulan soal cadangan tertinjau guru | Menghindari beban tinjauan per siswa sekaligus mencegah soal kelas tak tertinjau |
| D06 | Monolit modular + job Postgres (dengan driver transaksional `dbTx` Pool) | Menghindari kompleksitas server/Redis tambahan; *diperbarui dari hasil Audit Fase 0 (`C02`)* |
| D07 | XP terpisah dari bukti pemahaman/nilai; nol nyawa berbayar | Menjaga motivasi sehat dan kejujuran data belajar |
| D08 | Identitas penjelajah original; referensi hanya inspirasi bukan sumber aset | Diferensiasi kuat dan kebersihan hak cipta |
| D09 | Bahasa Indonesia utama, web responsif, tanpa aplikasi mobile native | Sesuai target MVP kompetisi dan akses perangkat luas |
| D10 | Tanpa fitur sosial publik maupun ujian rapor resmi di P0 | Menjaga privasi pelajar, keamanan moderasi, dan fokus scope |

## Pertanyaan Terbuka (Owner / Tim untuk Menetapkan)

| ID | Pertanyaan | Default / Dampak |
|---|---|---|
| Q01 | Apakah IDN Fest mengizinkan penggunaan ulang proyek UjianKu, konten AI, serta bagaimana kategori, tema, dan tanggal resminya? | Tahan pengumpulan lomba sampai terkonfirmasi. Wajib deklarasi jujur penggunaan ulang. |
| Q02 | Bagaimana skema, bank soal, timer/uji ulang, dan baseline tes aktual UjianKu? | **Selesai diaudit (2026-12-13)** di `docs/IMPLEMENTATION_AUDIT.md`. Bank soal reusable ada, tetapi `neon-http`, bug 0-essay `grading.ts`, bug regex `material.ts`, dan 25 CVE perlu ditangani di Slice 0. |
| Q03 | Bisakah mesin ujian lama menjalankan set soal tetap terverifikasi? | Butuh adapter minimal (`createFixedChallengeExam` + bobot 100% PG saat 0 essay + hidrasi `GET`) tanpa memotong keamanan/timer. |
| Q04 | Apakah paket hosting mendukung trigger/durasi job persisten? | Perlu konfirmasi paket hosting (Vercel Hobby/Pro/self-hosted). Default P0: tabel `generation_jobs` + endpoint `POST /api/internal/jobs/run` ber-secret + bounded stage runner. |
| Q05 | Siapa yang memberikan kapabilitas guru (`user_capabilities`)? | Default P0: akun guru demo seed + pemberian eksplisit oleh owner/CLI; mode guru mandiri hanya setelah tinjauan privasi. |
| Q06 | Bagaimana identitas visual, jalur belajar, dan maskot EduHub? | **Diputuskan Hammad (2026-12-14):** Nuansa petualangan/fantasi ringan ala Duolingo diperbolehkan dan didorong, namun harus bersifat **umum untuk seluruh mapel SD/SMP/SMA** sesuai UjianKu — **tidak menjerumus ke cyber/IT/drone**. Materi demo memakai IPA umum (*Ekosistem & Rantai Makanan*, kelas `VIII A — Demo`), dengan karakter pendamping & aset peta original disepakati di `D1`. |
| Q07 | Apa kendala nyata guru & siswa di lapangan? | Jalankan uji coba kecil sesuai dokumen 01; belum mengklaim bukti peningkatan belajar sebelum diukur. |
| Q08 | Bagaimana ketentuan penyedia AI, retensi, batasan usia, dan izin sekolah/wali? | Demo kompetisi hanya memakai data sintetis hingga tinjauan legal selesai untuk siswa nyata. |
| Q09 | Bagaimana aturan retensi, penghapusan, arsip, dan kontak dukungan? | Perlu persetujuan owner sebelum rilis publik; usulan angka ada di dokumen 11. |
| Q10 | Apa yang terjadi jika kelas diarsipkan saat siswa sedang mengerjakan sesi? | Usulan: anggota sah yang sudah mulai boleh menyelesaikan sesi; arsip menolak mulai baru; anggota yang dicabut langsung ditolak seketika. |
| Q11 | Berapa kuota, batas biaya, dan kebijakan API key Gemini? | Audit menemukan rotasi 3 key di `lib/gemini.ts`; perlu konfirmasi owner untuk beralih ke 1 key utama + kuota DB ketat sesuai batas penyedia. |
| Q12 | Bagaimana anggaran waktu, pembagian tim 3 orang, dan pemangkasan P0 bila mepet? | **Tim 3 orang ditetapkan (2026-12-13):** Hammad (Leader), Ziyad (Fitur/Backend/AI), Dzaki (UI/UX/Frontend) di `docs/TEAM_WORKFLOW.md`. |
| Q13 | Apakah file dokumen mentah perlu disimpan untuk pratinjau guru? | **Diputuskan Hammad (2026-12-21):** Gunakan **UploadThing** untuk seluruh unggahan file/media (avatar/aset pengguna maupun file materi PDF/DOCX/PPTX `<=10MB`). Wajib memakai akses privat/signed URL, middleware auth + kepemilikan DB, validasi MIME+magic bytes, rate limit, penghapusan sinkron (`UTApi.deleteFiles`), dan rotasi kredensial sebelum staging/produksi. |
| Q14 | Bagaimana batas akses publik/tamu vs akun login? | Pertahankan mode tamu pada UjianKu klasik; wajib login untuk menyimpan petualangan EduHub dan bergabung kelas. |
| Q15 | Apakah ujian resmi berisiko tinggi masuk MVP? | Tidak di P0. Hanya latihan klasik dan tantangan akhir berisiko rendah. |

## Catatan Perubahan (*Change Control*)

Setiap kali audit atau implementasi menemukan konflik, catat: tanggal, ID, spesifikasi awal, temuan aktual repo, usulan perubahan, dampak keamanan, persetujuan owner bila perlu, dan file terdampak.

- **2026-12-13 · D06 / C02:** Audit Fase 0 menemukan `lib/db/index.ts` memakai `drizzle-orm/neon-http` (tidak mendukung transaksi interaktif / `FOR UPDATE SKIP LOCKED`). **Perubahan:** tambah klien `drizzle-orm/neon-serverless` `Pool` (`dbTx`) di Slice 0 untuk seluruh transaksi EduHub. File: `docs/IMPLEMENTATION_AUDIT.md`, `docs/08_ARCHITECTURE.md`, `docs/TEAM_WORKFLOW.md`.
- **2026-12-13 · Q12:** Pembagian tim 3 orang (Hammad, Ziyad, Dzaki), kunci kepemilikan file, 8 repositori wajib anti-slop & keamanan, dan Gerbang Identitas Agent ditambahkan ke `AGENTS.md`, `CLAUDE.md`, `docs/TEAM_WORKFLOW.md`, dan `README.md`.
- **2026-12-14 · Q06:** Hammad memutuskan arah visual EduHub tetap bernuansa **petualangan/fantasi ceria bergaya Duolingo**, tetapi bersifat **umum untuk semua mata pelajaran SD/SMP/SMA** sesuai UjianKu — menghapus tema cyber/IT (*Cyber City*, drone *Pip*, materi TKJ/DNS/DHCP) dan mengganti demo fixture ke IPA umum (*Ekosistem & Rantai Makanan*, kelas `VIII A — Demo`). File: `docs/00_PRODUCT_CONCEPT.md`, `docs/04_UX_FLOWS.md`, `docs/05_DESIGN_SYSTEM.md`, `docs/10_API_CONTRACTS.md`, `docs/14_CONTENT_DEMO.md`, `docs/TASK_BOARD.md`, `docs/TEAM_WORKFLOW.md`, `README.md`, `types/eduhub.ts`.
- **2026-12-21 · Q13:** Hammad menyetujui pemakaian **UploadThing** untuk seluruh kebutuhan penyimpanan file/media EduHub (avatar/gambar serta file materi unggahan PDF/DOCX/PPTX `<=10MB`), menggantikan default "nol file mentah di MVP". **Terimplementasi (2026-12-23):** dipasang `uploadthing@7.7.4` + `@uploadthing/react@7.3.3` (dengan override keamanan `effect@^3.22.6` & `@effect/platform@^0.97.2` -> `0` CVE produksi), migrasi aditif `0009_eduhub_storage_keys.sql` di Neon PG `18.7`, `lib/storage/*`, `/api/uploadthing`, dan `/api/upload` (validasi magic-bytes dulu + rollback hapus UploadThing bila insert DB gagal). **Keterbatasan terverifikasi:** UploadThing Free Tier menolak `acl=private` (`400`), sehingga `UPLOADTHING_PRIVATE_ACL=false` menjadi default sampai upgrade paket berbayar; dokumen materi memakai `contentDisposition: "attachment"`, `storageKey` tidak pernah diekspos ke DTO daftar, dan UI wajib memperingatkan pengguna agar tidak mengunggah dokumen PII rahasia. File: `package.json`, `next.config.ts`, `lib/db/schema.ts`, `lib/db/migrations/0009_eduhub_storage_keys.sql`, `lib/storage/*`, `app/api/uploadthing/*`, `app/api/upload/route.ts`, `lib/rate-limit.ts`, `types/eduhub.ts`, `tests/storage.test.ts`, `.env.example`, `docs/*`.
- **2026-12-23 · Peringkat:** Hammad menyetujui papan peringkat mingguan untuk kelas sendiri, sesama tingkat, dan semua EduHub. Bawaannya menyala dan murid bisa mematikannya. Spesifikasi awal menolak papan peringkat publik dan menyebutnya opt-in; bagian itu diubah. Tinjauan privasi anak tetap wajib sebelum rilis. File: `docs/02`, `03`, `06`, `09`, `10`, `11`.
- **2026-12-23 · Desain & urutan tugas:** Hammad meminta desain Claude Design dipasang sekaligus dengan backend `Z3` sampai `Z5` dan tampilan `D3` sampai `D5`, termasuk mengubah file milik Dzaki. Status di papan tugas tidak diubah; menunggu cek Hammad.
- **2026-12-23 · Q03:** Tantangan akhir memakai `activity_sessions`, bukan adaptor mesin ujian lama. Skornya tetap dihitung server dan pembahasan baru keluar sesudah dikumpulkan, tetapi belum ada timer. UjianKu klasik tidak disentuh mesinnya.
- **2026-12-23 · Q04:** Halaman status memanggil `POST /api/generations/:id/advance` untuk menjalankan satu tahap per panggilan. Tanpa penjadwal luar yang memanggil `/api/internal/jobs/run`, penyusunan berhenti sementara kalau halamannya ditutup dan lanjut saat dibuka lagi.
- **2026-12-23 · Kelas:** Kode kelas hanya tampil saat dibuat atau diganti karena yang disimpan cuma digest-nya. Skema belum punya tenggat tugas, jadi tanggal kumpul di desain tidak dipasang.
- **2026-12-24 · Superadmin:** Hammad meminta dashboard pengunjung dan pengguna baru. Aksesnya kapabilitas `superadmin` di `user_capabilities`, diberikan lewat `node scripts/superadmin.ts email`, bukan lewat aplikasi. Trafik dihitung sendiri tanpa layanan pihak ketiga. Pengunjung unik hanya bisa dihitung per hari, jadi rentang panjang memakai rata-rata harian.
- **2026-12-24 · Google:** Tombol Google ada di halaman masuk dan daftar. Di produksi tombolnya disembunyikan selama `AUTH_GOOGLE_ID` atau `AUTH_GOOGLE_SECRET` kosong.
- **2026-12-24 · Grup chat kelas:** Hammad meminta grup chat per kelas. Spesifikasi awal menaruh chat di luar cakupan karena penggunanya anak; bagian itu diubah menjadi hanya grup kelas bersama guru, tanpa pesan pribadi dan tanpa kirim gambar atau file. Pesan baru diambil tiap 5 detik selama halaman terbuka karena hosting belum memakai koneksi langsung. Tinjauan privasi anak tetap wajib sebelum rilis. File: `docs/03`, `09`, `10`, `11`.
- **2026-12-24 · Riwayat UjianKu:** Riwayat pindah dari `/dashboard` ke tab Riwayat di profil supaya tidak ada dua halaman dengan isi sama; alamat lama diarahkan ke sana. Guru tidak bisa melihatnya.
- **2026-12-24 · Murid aktif:** Dihitung dari akun yang menyelesaikan aktivitas belajar atau ujian, bukan sekadar login. Murid berarti akun tanpa kapabilitas guru atau superadmin.
- **2026-12-24 · Desain dikunci:** Hammad mengunci redesign sebagai tampilan final di `docs/DESAIN_TERKUNCI.md`. `Z3`–`Z5` dan `D3`–`D5` diganti hasil redesign, `H4` digabung ke `H3`, isi `Z6` dan `D6` ditulis ulang, serta `Z7`, `Z8`, `D7`, dan `D8` ditambahkan. Mengunci desain bukan ACC untuk kodenya; itu tetap dicek di `H3`.
- **2026-12-24 · Bahasa Inggris (mengubah D09):** Hammad meminta mode bahasa Inggris karena lombanya internasional. Semua teks layar dan pesan galat punya terjemahan di `lib/i18n/en.ts`. Petualangan baru disusun dalam bahasa yang sedang dipakai; soal UjianKu klasik tetap berbahasa Indonesia karena mesinnya tidak disentuh.
- **2026-12-24 · Desain sama persis dengan web:** Hammad meminta gambar desain dan aplikasi sama. Layar dan animasi yang beda sudah disamakan di dua sisi, dan gambar di `docs/desain` dibuat ulang.
- **2026-12-24 · Audit `H3` & migrasi Neon (`0010`–`0012`):** Redesign diaudit keamanan & kompatibilitasnya tanpa mengubah tampilan terkunci, 4 tambalan keamanan diterapkan (`retry` cek job aktif + kuota harian, rate limit `activityCheck`, kecualikan superadmin dari papan peringkat murid, jejak `audit_events` + cek `404` pada moderasi chat superadmin), `Claude outputs/` dan `data/kurikulum-1.json` dikecualikan di `.gitignore`, dan migrasi `0010`–`0012` dipasang di Neon PG `18.7` (`13` migrasi, `39` tabel).
- **2026-12-24 · Kontras `.eh-disc-done` (`D7`):** Hammad menyetujui Pilihan A — mengubah warna ikon centang pada `.eh-disc-done` di `app/globals.css` dari `#FFFFFF` (`2.09:1`) ke `#24243A` (`>=7:1` di atas `#3CCB82`) agar lulus WCAG 1.4.11 sambil mempertahankan warna latar hijau terkunci `#3CCB82`.
- **2026-12-24 · Belum diputuskan final (untuk `Z8`):**
  - Masa simpan pesan chat kelas — usulan bawaan: `90 hari` untuk pesan biasa, pesan yang pernah dilaporkan ditahan sampai laporan selesai.
  - Penjadwal `POST /api/internal/jobs/run` — usulan bawaan: cron eksternal `1–5 menit` memakai `x-job-runner-secret`, dengan fallback `/advance` saat halaman status terbuka.
  - Akun superadmin ditetapkan Hammad: `hello@hammad.studio` (menunggu pendaftaran akun di EduHub lalu jalankan `node scripts/superadmin.ts hello@hammad.studio`). Menunggu pengisian `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `GEMINI_API_KEY_1` di `.env.local` sebelum `Z7`.
