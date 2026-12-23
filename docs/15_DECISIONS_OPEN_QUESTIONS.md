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
