# 02 — Ruang Lingkup & Prioritas

P0 = wajib untuk MVP kompetisi; P1 = hanya dikerjakan setelah seluruh gerbang P0 lulus; P2 = pengembangan masa depan. Fungsionalitas UjianKu yang ada tetap dipertahankan kecuali owner menyetujui perubahan. Ruang lingkup adalah batas atas, bukan perlombaan memperbanyak fitur.

| Area | P0 (Wajib MVP) | P1 / P2 (Nanti) |
|---|---|---|
| Autentikasi | Login yang sudah ada; izin workspace guru/siswa | P1 personalisasi onboarding; P2 SSO institusi |
| Landing | Identitas ceria original, CTA jelas, responsif | P1 animasi/video lebih kaya |
| Generate petualangan | Topik atau materi didukung yang ada, 3–5 topik, draft tertinjau, template deterministik | P1 lebih banyak tema dunia; P2 pembuatan visual AI |
| Aktivitas | Pelajaran mikro, Pilihan Ganda, Benar/Salah, Menjodohkan, Tantangan Akhir | P1 urutkan/isian/flashcard; P2 simulasi/audio |
| Progres | Peta, status selesai/tersedia/berikutnya/tinjau ulang, pemulihan | P1 *spaced repetition* opsional |
| Gamifikasi | Buku besar XP, bintang penyelesaian, streak harian (tanpa hukuman), selebrasi selesai | P1 kosmetik/quest harian; papan peringkat mingguan menyala otomatis dan bisa dimatikan murid |
| Guru | Buat kelas, kode undangan, generate/edit/terbitkan perjalanan, dashboard progres | P1 duplikasi publikasi kelas; P2 admin sekolah |
| Mandiri | Pembuatan pribadi, bermain, hasil, riwayat latihan | P1 pustaka/pencarian lebih lengkap |
| Legacy UjianKu | Generate ujian klasik, timer, submit, uji ulang, statistik | Tanpa rewrite kecuali audit mewajibkan |
| Aksesibilitas | Keyboard, kontras, umpan balik screen reader, mobile, reduced motion | Bahasa Inggris sudah ada di semua layar |
| Keandalan | Persistensi job, error/coba lagi, rate limit, log, tes keamanan, demo seed | P1 observabilitas lebih lanjut |

## Pengecualian Eksplisit (Di Luar Scope)

Ujian sekolah resmi & integrasi lockdown browser; rapor/nilai resmi; alur tugas LMS penuh; HR/absensi; dashboard orang tua; ERP multi-sekolah; integrasi WhatsApp; marketplace; konten sosial publik; multiplayer real-time; tutor suara; kode game bebas buatan AI; mata uang berbayar, nyawa/hati, loot box; aplikasi mobile native; editor alur kerja visual; layanan vector DB/RAG besar; AI tutor wajib. Tidak mengasumsikan langganan Redis/VPS baru.

## Pemangkasan P0 (Jika Waktu Terbatas)

Pertama, pangkas seluruh P1/P2 dan dekorasi rumit. Berikutnya, pangkas aktivitas Menjodohkan (pertahankan PG dan Benar/Salah) atau gunakan satu tema dunia saja; wajib pertahankan generate dari sumber, satu peta, umpan balik latihan, misi pemulihan, dan alur terbit/progres kelas. Setiap pemangkasan P0 wajib dicatat dan disetujui owner, serta tercermin di demo dan PRD. Pertahankan alur ujian klasik tetap stabil. Jangan pernah menghapus keamanan, dasar aksesibilitas, tinjauan guru, atau penanganan error demi fitur visual.

## Gerbang MVP (Gates)

- **G0:** Audit repo selesai; keputusan izin penggunaan ulang untuk kompetisi dicatat (pengembangan lokal privat boleh jalan sebelum konfirmasi lomba).
- **G1:** Sumber/topik pribadi → draft tervalidasi → peta aktif → percobaan aktivitas tersimpan di DB.
- **G2:** Bukti jawaban salah → rekomendasi pemulihan → soal baru → pembaruan progres, plus ujian UjianKu klasik tetap berjalan.
- **G3:** Guru buat kelas/gabung/tinjau/terbitkan → siswa main di kelas → agregasi nyata guru; serangan akses lintas pengguna/kelas gagal.
- **G4:** Poles visual original, uji responsif/aksesibilitas, nol tombol rusak, QA regresi staging, demo dan keterbatasan terdokumentasi.

Target P0 ini merupakan usulan awal, bukan daftar kontrak kaku yang tak boleh disesuaikan. Konfirmasi prioritas setelah audit; utamakan satu pengalaman end-to-end yang luar biasa.
