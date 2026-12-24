# 03 — Dokumen Kebutuhan Produk (PRD)

## Aktor dan Aturan Utama

Pengunjung melihat halaman landing dan latihan tamu yang sudah didukung. Pelajar terautentikasi memiliki petualangan dan riwayat pribadi. Guru membuat kelas dan draft kelas; pengguna yang sama juga bisa belajar mandiri. Kapabilitas guru diberikan secara eksplisit melalui kebijakan onboarding aman (lihat dokumen 11 & 15); keanggotaan berlaku per kelas, bukan izin global. P0 tidak memakai admin tingkat sekolah. Guru hanya melihat aktivitas dalam lingkup kelas miliknya, bukan latihan pribadi siswa. Partisipasi dan latihan kelas bukan nilai akademik resmi.

## Kebutuhan Inti (P0)

| ID | User story / kebutuhan | Kriteria penerimaan |
|---|---|---|
| FR-01 | Sebagai pengunjung saya memahami produk dan bisa mulai | Landing menjelaskan petualangan belajar AI, demo/CTA, navigasi mobile, nol klaim palsu; pintu masuk latihan klasik mudah dijangkau |
| FR-02 | Sebagai pengguna saya login dan berpindah workspace | Login lama tetap berjalan; tampilan belajar default; guru berwenang bisa berpindah; peran diverifikasi di server, bukan cuma UI |
| FR-03 | Sebagai siswa/guru saya memberi sumber belajar | Pilih topik atau unggah PDF/DOCX/PPTX <=10MB lewat pipeline ada; validasi di server; tampilkan sukses/gagal ekstraksi; file disimpan privat di UploadThing (`Q13`) dengan hapus sinkron |
| FR-04 | Saya membuat perjalanan belajar | Buat job generate persisten; tampilkan status queued/generating/validating/ready/failed; klik ulang tidak menggandakan dunia; sumber/topik terlacak |
| FR-05 | Saya memeriksa draft | 3–5 topik koheren, pelajaran singkat, minimal 1 latihan interaktif per topik, tantangan akhir; label output AI; pratinjau referensi sumber & lapor/edit kesalahan; nol HTML mentah model |
| FR-06 | Saya memulai perjalanan pribadi | Pemilik mengaktifkan draft valid tanpa publikasi kelas; versi asli permanen; peta dan progres bertahan saat halaman di-refresh |
| FR-07 | Saya memainkan aktivitas mini | PG, Benar/Salah, Menjodohkan dengan alternatif aksesibel; server hanya menerima percobaan valid; umpan balik instan sesudah submit; nol kunci jawaban di payload sebelum menjawab; error bisa diulang |
| FR-08 | Saya mengerjakan tantangan akhir | Pakai ulang mesin UjianKu sesuai hasil audit; tenggat server dan finalisasi tunggal; nol umpan balik/kunci sampai finalisasi tantangan; skor & ringkasan tampil |
| FR-09 | Saya tahu apa yang harus dilatih berikutnya | Hitung bukti per topik dari item unik ternilai; jelaskan alasan rekomendasi pemulihan; ambil/buat soal baru dalam topik disetujui; tidak mengunci keras akibat jawaban salah |
| FR-10 | Saya melacak progres | Node selesai dan penanda tinjau ulang berasal dari bukti tersimpan, XP diberikan sekali per penyelesaian unik yang berhak, streak hari lokal; XP tidak pernah ditampilkan sebagai nilai resmi |
| FR-11 | Sebagai guru saya membuat kelas | Nama, deskripsi opsional, kode undangan; keanggotaan pemilik dibuat atomik; kode bisa dicabut/dirotasi; daftar kelas terisolasi |
| FR-12 | Sebagai siswa saya bergabung ke kelas | Wajib login; kode aktif valid, gabung ganda aman; tampilkan konfirmasi dan kartu kelas; kode undangan tidak pernah memberi hak guru |
| FR-13 | Sebagai guru saya menerbitkan dunia tertinjau | Pratinjau seluruh konten; edit/hapus/regenerate item draft; konfirmasi tinjauan atas revisi persis; terbitkan ke kelas milik sendiri; versi terbit tidak bisa diubah di tempat |
| FR-14 | Sebagai siswa saya memainkan dunia kelas | Keanggotaan dan status publikasi dicek tiap permintaan; latihan pribadi terisolasi; progres tersimpan per penugasan kelas; riwayat pribadi tidak ikut terbagi |
| FR-15 | Sebagai guru saya memantau progres kelas | Tampilkan terdaftar/mulai/selesai, ketepatan per topik & indikator perlu tinjau ulang lengkap dengan denominator nyata; hanya data kelas terkait; nol skor palsu untuk siswa yang belum mencoba |
| FR-16 | Saya mengakses UjianKu klasik | Kebijakan tamu/login lama tetap berlaku; rute buat/submit/uji ulang/ringkasan lama berjalan seperti semula; tautan navigasi ke latihan klasik tersedia |
| FR-17 | Saya pulih dari kegagalan | Coba lagi gagal generate, penjelasan sumber tidak valid, state kosong, coba lagi jaringan, loading aksesibel; nol spinner tak berujung, nol penyelesaian hantu |
| FR-18 | Saya mengelola privasi | Pemberitahuan penggunaan sumber jelas, hapus materi/petualangan pribadi bila diizinkan; penjelasan retensi versi kelas; pengaturan gerak/suara; lapor masalah soal |

## Aturan Perilaku

**Status draft:** Proses generate direpresentasikan oleh tabel job; revisi petualangan bergerak `DRAFT` → `READY` (tervalidasi) → `ACTIVE` (pribadi) atau `PUBLISHED` (penugasan kelas menunjuk ke versi ini) → `ARCHIVED`. Mengedit draft `READY` menaikkan nomor revisi dan membatalkan persetujuan tinjauan sebelumnya. Konten yang sudah aktif atau terbit bersifat permanen (*immutable*); perbaikan membuat revisi baru sementara percobaan lama tetap tertaut pada snapshot sebelumnya. Tidak ada pergantian versi diam-diam di tengah percobaan. Kelas dapat menugaskan versi terbaru sebagai publikasi terpisah dan mengarsipkan publikasi lama tanpa menghapus hasil belajar siswa.

**Sesi aktivitas:** Ambil konten publik → submit sekali per sesi → validasi dan nilai di server → umpan balik; refresh sesudah sukses memuat hasil yang sama. Pengulangan sengaja membuat sesi baru; penyelesaian pertama hanya memberi XP sekali per konteks/node. Tantangan akhir memakai batas waktu ujian dan submit di server; tanpa mempercayai skor klien. Tantangan kedaluwarsa difinalisasi lewat mekanisme aman yang ada atau rekonsiliasi server teraudit; tanpa menerima jawaban terlambat.

**Penyelesaian:** Selesai pelajaran mencatat telah dibaca/diakui, bukan klaim penguasaan materi. Penyelesaian petualangan berarti seluruh node belajar wajib dan tantangan akhir telah diselesaikan/dikumpulkan (skor bukan gerbang kunci keras); pemulihan opsional tetap bisa direkomendasikan. Node lanjutan disarankan berurutan namun pelajar bebas menjelajah/mengulang setelah mulai; tanpa kunci hukuman. Progres kelas terpisah dari total hadiah akun pribadi.

## Kebutuhan Non-Fungsional

- Tata letak mobile `360px` dan desktop `1440px`, tanpa scroll horizontal di rute inti. Fokus keyboard jelas dan kontras terbaca. Preferensi *reduced motion* dihormati.
- Target baca normal ter-cache p95 < 1,5 detik pada staging beban ringan (di luar variasi jaringan/penyedia); pekerjaan AI asinkron dan dapat dibatalkan bila memungkinkan. Laporkan angka terukur nyata, bukan asumsi.
- Batasi panjang teks ekstraksi dan akses pemilik; file unggahan mentah dikelola privat lewat UploadThing (`Q13`, wajib hapus sinkron saat materi/akun dihapus). Penyedia AI hanya menerima teks sumber minimal dan ID anonim bila perlu. Jangan kirim detail pribadi siswa tanpa alasan.
- Semua operasi tulis wajib terautentikasi kecuali jalur tamu lama yang diaudit eksplisit; skema ketat, otorisasi, idempotensi, dan transaksi DB. Dilarang melakukan panggilan jaringan eksternal di dalam transaksi DB yang terbuka.
- Kuota generate dan batas percobaan ulang; tanpa biaya tersembunyi; kegagalan aman diulang. Integritas data dan rollback diverifikasi.

## Tidak Dibutuhkan di P0

LMS/ERP penuh, nilai rapor resmi, chat pribadi antar murid atau chat di luar kelas, papan peringkat yang bisa dibuka tanpa login, admin sekolah, multiplayer real-time, proctoring berisiko tinggi. Fitur P1 menunggu prioritas owner sesudah P0 tuntas.
