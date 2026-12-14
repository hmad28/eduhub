# 00 — Konsep & Visi Produk

## Identitas

- Nama: **EduHub** (nama kerja; tanpa branding Synapse).
- Tagline: **Setiap pelajaran adalah petualangan baru.**
- Kategori: platform belajar interaktif / LMS ringan, ditenagai mesin penilaian (*assessment engine*).
- Posisi produk: mengubah materi belajar apa pun yang didukung menjadi perjalanan belajar interaktif dan terpersonalisasi, tanpa meminta guru merancang game secara manual.
- Arah kompetisi: menyelaraskan eksplorasi, kreativitas, dan akses belajar dengan tema IDN Fest yang dituju; konfirmasi syarat resmi di dokumen 13 dan 15.

## Nilai Utama Produk

Dokumen statis sering terasa sulit dimulai, dan latihan soal berulang belum tentu mengarahkan siswa pada topik yang benar-benar dibutuhkan. Merancang aktivitas interaktif secara manual juga menyita waktu guru. EduHub mengusulkan satu pipeline terpadu: materi sumber → peta topik tervalidasi → pelajaran singkat & aktivitas → bukti penilaian → misi pemulihan terarah → progres berkelanjutan. Pipeline terpadu inilah inovasinya, bukan klaim bahwa AI, gamifikasi, kuis, atau pembelajaran adaptif belum pernah ada sebelumnya.

### Dua mode, satu mesin

| | Mode Mandiri (Independent) | Mode Kelas (Classroom) |
|---|---|---|
| Cara masuk | Pilih topik atau unggah materi sendiri | Gabung kelas guru dengan kode undangan |
| Pemilik | Siswa / pemilik akun | Guru pemilik konten kelas |
| Pembuatan konten | Siswa membuat perjalanannya sendiri | Guru membuat satu perjalanan bersama |
| Tinjauan | Label buatan AI, fitur lapor, dan referensi sumber | Guru mengedit & menyetujui versi permanen sebelum terbit |
| Adaptasi | Latihan terpersonalisasi | Latihan terpersonalisasi dalam topik & kebijakan konten yang disetujui |
| Visibilitas | Pribadi milik siswa | Percobaan & progres kelas terlihat oleh guru terkait |
| Penilaian | Latihan berisiko rendah (*low-stakes*) | Aktivitas belajar, bukan ujian resmi berisiko tinggi pada MVP |

Penggunaan mandiri tidak boleh mensyaratkan keikutsertaan guru atau pendaftaran sekolah. Siswa yang tergabung dalam kelas tetap dapat membuat petualangan pribadi. Tidak ada berbagi otomatis atas unggahan pribadi, riwayat latihan pribadi, atau XP pribadi ke guru.

## Pilar Produk

1. **Dynamic Adventure (Petualangan Dinamis):** peta original berisi node belajar yang dihasilkan dari topik atau dokumen yang didukung, ditampilkan dengan dunia visual reusable dan interaksi singkat bervariasi.
2. **Assessment Loop (Siklus Penilaian):** mesin ujian UjianKu menyediakan penilaian sisi server yang tepercaya dan hasil latihan. Aktivitas mini memberi penjelasan instan; tantangan akhir memakai model umpan balik tertunda yang sudah ada.
3. **Adaptive Recovery (Pemulihan Adaptif):** bukti dari jawaban pelajar merekomendasikan misi pemulihan (*comeback mission*) yang terfokus, menjelaskan alasannya, dan memberi soal baru agar siswa memahami konsep bukan menghafal kunci.
4. **Teacher Studio:** unggah → generate → tinjau/edit → terbitkan → pantau. Progres kelas diagregasi otomatis dari aktivitas nyata, tanpa formulir tambahan siswa atau rekap manual.

## Contoh Pengalaman

Seorang siswa mengunggah catatan IPA tentang ekosistem dan rantai makanan. Generator mengidentifikasi topik komponen ekosistem, produsen dan fotosintesis, rantai makanan, serta pengurai. Peta petualangan berisi pelajaran singkat, menjodohkan, pertanyaan cepat, dan tantangan akhir. Jika soal rantai makanan banyak salah, sistem merekomendasikan misi dua menit tentang rantai makanan, lalu memberi soal baru. Peta petualangan berubah secara visual untuk menampilkan progres dan saran tinjau ulang, dan tidak pernah mengarang nilai rapor akhir hanya berdasarkan XP.

Guru dapat menerbitkan petualangan yang sama ke kelas VIII A. Siswa belajar mandiri sesuai ritme masing-masing, sementara guru melihat jumlah penyelesaian dan ketepatan teramati per topik tanpa mengonfigurasi mesin aturan apa pun. Tinjauan guru berlaku pada konten kelas bersama; hasil latihan pribadi siswa tetap terisolasi.

## Mengapa Tidak Membangun LMS Besar?

Produk LMS yang sudah ada telah mengelola kelas, penugasan, ujian, pelaporan, dan sebagian memiliki jalur adaptif serta authoring AI. Produk catatan AI juga sudah mengubah dokumen menjadi alat bantu belajar. EduHub bersaing lewat pengalaman terfokus: petualangan *playable* yang dihasilkan otomatis dengan penilaian terstruktur dan pemulihan adaptif melalui alur guru yang seminimal mungkin. Desain ini dapat diuji dan bukan klaim kebaruan pertama di pasar. Hindari klaim perbandingan kompetitor yang luas dan tidak terverifikasi saat presentasi.

## Prinsip Produk

- Menyenangkan, bukan kekanak-kanakan: usia pelajar beragam; siswa dapat memilih ritme sendiri dan mengaktifkan pengurangan gerak (*reduced motion*).
- Belajar nomor satu: beri penghargaan atas aktivitas nyata, bukan klik tanpa henti; tidak ada mekanik keterlibatan yang memaksa.
- Pakai ulang sebelum membangun ulang: pertahankan UjianKu sebagai fitur latihan mandiri.
- Waktu guru berharga: tanpa konfigurasi alur kerja rumit, tanpa input ganda, tanpa paksaan memakai AI.
- AI yang jujur: bedakan materi buatan AI vs materi yang telah ditinjau guru, cantumkan lokasi sumber bila tersedia, laporkan ketidakpastian, dan izinkan perbaikan.
- Akses luas: web responsif *mobile-first*, siap dwibahasa, nyaman di perangkat biasa, tanpa integrasi sistem sekolah khusus.

## Batas Produk

Bukan ERP sekolah, bukan pengganti sistem keamanan ujian resmi, bukan pendeteksi plagiarisme AI, bukan game engine penuh atau jejaring sosial. Penilaian rapor resmi, laporan administratif sekolah, multiplayer real-time, dan integrasi eksternal berada di luar P0. Istilah LMS di sini merujuk pada distribusi belajar kelas dan pantauan progres ringan, bukan kelengkapan administratif regulasi.
