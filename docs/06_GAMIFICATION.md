# 06 — Gamifikasi, Progres & Hadiah

## Siklus Inti

Temukan sumber → baca pelajaran mikro → mainkan aktivitas singkat → terima umpan balik → progres / tinjau ulang → selesaikan tantangan akhir → rayakan. Target durasi pelajaran 1–3 menit, tantangan akhir 5–10 menit tergantung materi; jangan memaksakan batas waktu kaku pada latihan demi aksesibilitas. **XP mencerminkan partisipasi/penyelesaian, bukti pemahaman (*mastery evidence*) mencerminkan jawaban teramati.** Jangan pernah menggabungkan keduanya menjadi nilai rapor resmi.

## Jenis Node dan Status UI

| Tipe | Tujuan belajar | Syarat selesai |
|---|---|---|
| `LESSON` | Memperkenalkan konsep inti dan contoh | Pengguna mengonfirmasi setelah konten tampil; bukan klaim penguasaan |
| `PRACTICE` | Mengingat/menerapkan via PG, Benar/Salah, Menjodohkan | Submit valid yang dinilai server, benar maupun salah |
| `CHALLENGE` | Soal campuran lintas topik | Percobaan ujian akhir dinilai dan difinalisasi di server |
| `RECOVERY` | Mengulang topik memakai soal baru | Aktivitas selesai; memperbarui bukti topik |

Status: tersedia (*available*), disarankan/aktif (*recommended/current*), selesai (*completed*), dan disarankan tinjau ulang (*review suggested*). Jangan pernah mengunci akses akibat jawaban salah; panduan urutan linier bersifat opsional, bukan hukuman. Penanda tinjau ulang bisa tampil bersamaan dengan status selesai. Pengguna bebas mengulang node dan memilih topik lain. Versi dunia terbit bersifat tetap; rekomendasi pemulihan muncul sebagai misi sampingan yang terikat pada versi/konteks tersebut.

## Usulan Jadwal Hadiah Deterministik

| Peristiwa | XP | Kunci Deduplikasi |
|---|---:|---|
| Penyelesaian pelajaran pertama | 5 | `user + context + node + reward_type` |
| Penyelesaian latihan pertama | 10 | kunci sama; tidak bergantung skor |
| Penyelesaian pemulihan pertama | 10 | `user + context + recommendation_cycle_id`; batas 1 kali berhadiah per topik/hari |
| Penyelesaian tantangan akhir pertama | 25 | `user + context + challenge_node` |
| Penyelesaian petualangan pertama | 20 | `user + context + world_completion` |

Server sepenuhnya menghitung hadiah dan menyisipkan catatan ke buku besar (`xp_ledger`) memakai kunci peristiwa unik; total XP diturunkan dari buku besar (cache hanya boleh dengan rekonsiliasi). Pengulangan latihan diperbolehkan, tetapi tidak memberi XP ulang untuk peristiwa yang sama. Hadiah pemulihan dibatasi untuk mencegah *farming*. Tidak ada XP untuk generate/unggah dunia, sekadar klik, atau kecepatan menjawab. Batas XP harian (usulan `300 XP/akun/hari`) ditegakkan di server bila diperlukan; mencapai batas tidak pernah memblokir belajar. Progres kelas terpisah dari total hadiah akun pribadi. Jika pengguna menghapus konten, pertahankan atau anonimkan riwayat hadiah sesuai kebijakan penghapusan tanpa membocorkan materi yang dihapus.

### Bintang (*Stars*)

Bintang penyelesaian = 1 bintang saat menuntaskan latihan atau tantangan akhir. Bintang kualitas opsional: 2 bintang untuk `>= 70%` dan 3 bintang untuk `>= 90%` pada set soal ternilai; jika sampel sangat kecil, tampilkan skor/jumlah soal alih-alih label penguasaan. Tampilkan jelas apakah yang dipakai skor terbaru atau terbaik, bukan nilai tersembunyi. Bintang tidak pernah menjadi syarat membuka node berikutnya. Node pelajaran hanya menampilkan tanda centang selesai. Ambang ini adalah usulan, bukan indikator penguasaan terkalibrasi.

### Streak Harian

Satu hari lokal terhitung bila terdapat minimal satu aktivitas ternilai yang valid atau pelajaran selesai. Zona waktu default `Asia/Jakarta` untuk demo, pengguna bisa mengubah zona IANA valid di profil; server menurunkan tanggal lokal dari stempel waktu tepercaya. Perubahan zona waktu dibekukan untuk batas hadiah hari berjalan atau berlaku mulai hari berikutnya; dokumentasikan perilakunya. Hari kalender berurutan memperbarui streak. **Nol hukuman kehilangan streak, nol fitur bayar untuk menyelamatkan streak, nol tekanan notifikasi.** Tampilkan pesan ramah seperti *"Selamat datang kembali"* setelah jeda. Tangani streak nol/satu dengan tepat. Simpan catatan unik `(user_id, local_date)`; hitung streak saat ini & terpanjang dari tanggal tersimpan dengan kebijakan eksplisit (kemarin masih dianggap aktif sampai akhir hari ini).

## Hadiah P1 Opsional

Misi harian (*daily quest*) dari aktivitas yang direkomendasikan, avatar kosmetik original, dan lencana sederhana (petualangan pertama, comeback pertama). Nol pembelian koin, loot box, atau papan peringkat di P0. Papan peringkat (keputusan Hammad, 2026-12-23) masuk sesudah P0 dengan tiga cakupan: kelas sendiri, sesama tingkat kelas, dan semua EduHub. Isinya XP minggu berjalan yang mulai dari nol tiap Senin. Yang tampil hanya nama panggilan, avatar, dan tingkat kelas; tanpa nama sekolah, nilai akademik, atau hukuman untuk penggunaan rendah. Peringkat menyala otomatis; murid bisa mematikannya di Pengaturan, dan namanya langsung hilang dari semua cakupan. Wajib melewati tinjauan privasi anak sebelum dirilis.

## Mekanik Interaksi

PG: pilih satu opsi, klik Periksa, tampilkan penjelasan; Benar/Salah serupa. Menjodohkan: pilih istilah dan pasangan definisinya, tinjau pasangan terpilih, kirim; server membandingkan pasangan; skor MVP memakai pecahan pasangan benar sesuai dokumen 07 dan ditampilkan jelas. Tantangan akhir memakai mode umpan balik tertunda ala UjianKu. Pemulihan: penjelasan singkat lalu soal baru; tidak mewajibkan skor sempurna. Nada umpan balik positif namun jujur; jawaban salah tidak pernah menyerang identitas pelajar.

## Kasus Pinggiran & Penyalahgunaan

Permintaan jaringan berulang → kembalikan hasil & hadiah tersimpan, tanpa hitungan ganda. Penyelesaian bersamaan (*concurrent*) → constraint unik di DB yang menang. Versi pribadi baru tidak boleh membuka celah *farming* tak terbatas: batasi hadiah harian atau kaitkan keluarga versi bila diterapkan. Pengguna tanpa bukti topik → sarankan node urutan normal berikutnya. Uji perubahan zona waktu, penugasan terhapus, arsip, dan penghapusan akun. Animasi progres visual hanya mencerminkan data tersimpan dari server, bukan XP optimistis sebelum server mengonfirmasi.
