# 13 — Peta Jalan, Strategi Kompetisi & Demo

## Strategi

Bangun satu slice vertikal yang ramping namun sangat poles. Cerita produk: materi belajar apa pun yang didukung dapat berubah menjadi perjalanan interaktif; bukti dari jawaban siswa mengarahkan misi lanjutan yang tepat; guru cukup meninjau sekali lalu menerbitkannya ke kelas. Tunjukkan kode yang benar-benar bekerja dan kompromi desain yang jujur, bukan daftar fitur LMS yang serba setengah jadi. Arah keselarasan tema (sementara): eksplorasi dunia belajar lintas mata pelajaran, akses belajar mandiri yang ramah, dan penulisan materi edukasi kreatif berbantuan AI. Konfirmasi kategori, tema resmi, bobot penjurian, tanggal, dan syarat IDN Fest langsung ke panitia; dokumen ini tidak mengasumsikan buku panduan resmi. Jangan mengklaim kode lama UjianKu otomatis diizinkan tanpa konfirmasi.

## Urutan Sprint (Relatif, Tanpa Asumsi Tenggat Kaku)

| Fase | Hasil Utama | Gerbang |
|---|---|---|
| 0 — Audit | Audit repo UjianKu, tes baseline, cek aturan kompetisi, keputusan & rencana migrasi | G0 |
| 1 — Fondasi | Token desain, cangkang rute, skema sumber/job, otorisasi, satu dunia demo | build + smoke klasik |
| 2 — Inti petualangan | Pipeline generate dari sumber, pratinjau/aktivasi, peta, PG & Benar/Salah + umpan balik | G1 |
| 3 — Adaptasi | Menjodohkan bila sempat, bukti topik, misi pemulihan, XP/streak, integrasi Tantangan Akhir klasik | G2 |
| 4 — Slice guru | Buat/gabung kelas, tinjau/terbitkan draft, progres kelas terisolasi | G3 |
| 5 — Poles & validasi | Aset SVG original, mobile/aksesibilitas, pengujian penuh, uji coba kecil, demo & dokumentasi | G4 |

Usulan alokasi waktu: 10% audit/fondasi, 30% generate/player, 20% penilaian/adaptasi, 15% kelas guru, 25% poles/pengujian/pitch. Jika waktu sangat mepet: fokus pada satu tampilan jalur belajar universal yang sangat rapi, 2 tipe aktivitas (PG + Benar/Salah), studio guru minimal, tanpa dashboard tambahan — catat setiap pemangkasan secara transparan.

## Naskah Demo (3–5 Menit, Usulan)

| Segmen | Aksi | Yang Harus Dilihat Juri |
|---|---|---|
| 0:00–0:35 | Jelaskan masalah memakai contoh PDF | Materi statis pasif, guru repot bikin aktivitas manual, skor mentah tak memberi langkah berikut; sampaikan sebagai hipotesis jujur |
| 0:35–1:15 | Unggah materi sintetis lalu generate | Status job nyata; bila penyedia lambat pakai versi pra-generate dengan label jujur; tunjukkan referensi sumber (`sourceRefs`) |
| 1:15–1:50 | Guru meninjau lalu menerbitkan ke kelas contoh | Konfirmasi tinjauan revisi persis, tanpa konfigurasi game rumit |
| 1:50–2:50 | Pindah ke akun siswa, buka peta, mainkan aktivitas | UI original yang ceria, umpan balik instan, progres tersimpan |
| 2:50–3:30 | Buat jawaban salah sengaja, tampilkan misi pemulihan | Rekomendasi deterministik + soal cadangan baru yang belum dilihat beserta alasan jelasnya |
| 3:30–4:15 | Selesaikan tantangan / cek hasil kelas di dashboard guru | Skor dan progres nyata, agregasi guru dengan denominator akurat tanpa rekap manual |
| 4:15–5:00 | Jelaskan arsitektur, bukti, dan keterbatasan | Deklarasi jujur penggunaan ulang UjianKu, validasi AI, aksesibilitas, privasi, dan hasil uji coba bila benar-benar terkumpul |

Gunakan dua profil browser/akun seed (Guru Rina dan Siswa Nara), kelas sintetis, dan materi demo di dokumen 14. Siapkan tangkapan layar serta cadangan lokal/staging, bedakan jelas data seed vs data live. Jangan pernah memalsukan respons AI. Jika memakai observasi awal seed untuk memicu ambang rekomendasi pemulihan, jelaskan secara terbuka. Ukur latensi generate live satu kali sebelum presentasi. Pastikan tidak ada secret, nama siswa asli, atau kunci jawaban bocor di layar selain di tampilan tinjauan guru.

## Paket Pengumpulan (Konfirmasi Syarat Resmi Panitia)

- Deskripsi proyek: masalah, target pengguna, solusi, inovasi pipeline, bukti uji, dan keterbatasan.
- URL web aktif bila diizinkan, kredensial tes khusus akun demo sintetis, akses repositori sesuai ketentuan.
- Video demo singkat & tangkapan layar asli, catatan asal-usul & lisensi aset original serta dependensi.
- Diagram teknis, kontrol keamanan/privasi, serta deklarasi penggunaan AI dan karya terdahulu (UjianKu) sesuai aturan.
- Dokumentasikan akurat bagian mana yang baru dibanding UjianKu beserta commit dan tanggalnya. Jika kode lama dilarang panitia, jangan disamarkan: minta izin resmi atau bangun karya original yang patuh aturan.

## Usulan Naskah Pitch (Bahasa Indonesia)

> “EduHub mengubah materi belajar menjadi petualangan interaktif. Siswa tidak hanya melihat skor, tetapi mendapat misi latihan lanjutan berdasarkan jawaban mereka. Guru cukup meninjau satu rancangan dan membagikannya ke kelas, tanpa harus merancang game sendiri. Kami menggabungkan pembuatan konten terstruktur, assessment engine, dan adaptive progression dalam pengalaman belajar yang menyenangkan.”

Hindari klaim berlebihan seperti *"pertama di dunia"*, *"anti-curang 100%"*, *"pasti meningkatkan nilai"*, *"nol kerja guru"*, atau *"siap jutaan pengguna global"*. Tampilkan angka uji dari dokumen 01 hanya jika benar-benar diukur. Fokus utama penjurian: satu alur interaksi yang utuh dan berkesan, maskot original, animasi responsif & aksesibel, serta demo hidup yang benar-benar berjalan.
