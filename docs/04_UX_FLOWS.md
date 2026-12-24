# 04 — Alur UI/UX, Navigasi & Sistem

## Arsitektur Informasi (Usulan Rute; Sesuaikan dengan Repo Aktual)

| Rute | Kegunaan | Akses |
|---|---|---|
| `/` | Landing, pratinjau perjalanan contoh, CTA mulai; `/en` dan `/id` membuka bahasa tertentu | Publik |
| Rute auth lama | Masuk / daftar / OAuth | Publik |
| `/learn` | Beranda siswa: lanjutkan belajar, dunia kelas, pustaka pribadi | Wajib login |
| `/learn/new` | Pilih sumber/topik dan preferensi belajar | Wajib login |
| `/learn/generations/[id]` | Status job, coba lagi, pratinjau | Pemilik |
| `/learn/adventures/[id]` | Peta perjalanan pribadi/kelas (pakai konteks terotorisasi) | Pemilik / anggota |
| `/learn/adventures/[id]/play/[nodeId]` | Player aktivitas fokus | Pemilik / anggota |
| `/learn/adventures/[id]/results` | Progres dan rekomendasi pemulihan | Pemilik / anggota |
| `/learn/classes` | Gabung kode kelas, daftar kelas diikuti | Wajib login |
| `/teacher` | Teacher Studio, draft terbaru & daftar kelas | Guru |
| `/teacher/classes/[id]` | Progres kelas dan dunia terbit | Guru pemilik |
| `/teacher/adventures/[id]/review` | Editor draft, referensi sumber, publikasi | Pemilik |
| `/settings` | Profil, privasi, suara, pengurangan gerak | Wajib login |
| `/exam/*`, `/dashboard` lama | Latihan ujian (dulu UjianKu klasik), tampilan EduHub; tautkan dari Learn | Kebijakan lama |

Rute di atas bersifat konseptual, bukan klaim implementasi yang sudah ada. Jangan merusak tautan lama atau middleware rute. Jika memakai URL perjalanan bersama, sertakan ID konteks/penugasan secara eksplisit dan verifikasi keterkaitannya dengan versi yang dikunci serta keanggotaan pengguna. Jangan menebak konteks pribadi vs kelas yang ambigu.

## Spesifikasi Tiap Layar

| Layar | Tata letak / CTA utama | State kunci yang wajib ada |
|---|---|---|
| Landing | Hero dengan penjelajah original, pratinjau perjalanan singkat, penjelasan alur, CTA mulai belajar / masuk guru, tautan ke Latihan ujian | Tidak wajib login untuk melihat ringkasan, fallback statis, fokus keyboard terlihat |
| Beranda Learn | Kartu hero Lanjutkan Petualangan, ringkasan XP/streak ringkas, daftar perjalanan pribadi/kelas, tombol buat cepat; nav Petualangan, Pustaka, Kelas, Profil | State kosong pelajar baru dengan contoh; lanjut dari progres nyata; tidak wajib gabung kelas |
| Buat petualangan | Langkah 1 sumber (topik/file/materi hasil ekstraksi milik sendiri); langkah 2 jenjang/bahasa; langkah 3 pratinjau & info kuota gratis | Format tak didukung, gagal ekstraksi, kuota habis, batal/kembali, cegah klik ganda |
| Status generate | Maskot ramah + tahapan status aktual, tahap perkiraan nyata (bukan persen/waktu palsu), bisa ditinggal dan kembali | queued, running, validating, error bisa diulang, gagal terminal, ready |
| Tinjau draft | Pratinjau peta, kartu topik berurutan, referensi sumber, editor aktivitas, peringatan kualitas, CTA aktifkan/terbitkan | Blokir item cacat, revisi kedaluwarsa, konfirmasi edit belum simpan, centang tinjauan guru |
| Peta dunia | Banner dunia, progres bab, jalur berkelok berisi node berlabel singkat, CTA Lanjutkan lengket, misi sampingan pemulihan | Baru/berjalan/selesai/perlu tinjau ulang; alternatif daftar teks; tanpa kunci tersembunyi; alasan langkah berikutnya |
| Player | Mode fokus: tutup/kembali, progress bar ringkas, soal atau pelajaran, pilihan nyaman keyboard/sentuh, CTA Periksa | idle/loading, dipilih, mengirim, umpan balik benar/salah, error kirim ulang, selesai |
| Tantangan Akhir | UI ujian lama dengan cangkang bertema bila cocok, timer, navigasi soal, konfirmasi kumpulkan akhir | kedaluwarsa, sedang kirim, lanjutkan, final; nol kunci sampai finalisasi |
| Hasil | Skor/jumlah percobaan jelas, observasi per topik, XP didapat, saran misi pemulihan, kembali ke peta | Tampilkan eksplisit jika bukti belum cukup; nol klaim nilai resmi; pilihan tinjau ulang |
| Beranda Guru | Studio bersih, tombol utama Buat Petualangan, kartu kelas, draft menunggu tinjauan | Belum ada kelas, belum ada draft, atur undangan, error generate |
| Tinjauan Guru | Layar belah sumber/topik dan pratinjau; tab di mobile; edit soal & penjelasan, dialog publikasi | Revisi usang, kunci tidak valid, belum punya kelas, konfirmasi revisi persis yang ditinjau |
| Dashboard Kelas | Judul kelas, rotasi kode gabung, daftar penugasan, angka penyelesaian, agregasi topik & status siswa | Belum ada siswa, belum ada percobaan, publikasi diarsipkan, bukti belum cukup |
| Profil / Pengaturan | Preferensi gerak/suara, opsi hapus data pribadi, tautan Latihan ujian | Konfirmasi hapus, pemberitahuan retensi, sukses/error; nol notifikasi menghukum |

### Navigasi Siswa
Desktop memakai sidebar ringkas (Petualangan, Pustaka, Kelas, Profil) ditambah ringkasan XP/streak dan pengaturan di atas. Mobile memakai bottom nav untuk 4 menu inti yang sama; saat masuk Player, sembunyikan navigasi utama agar fokus. Hindari merender kedua nav bersamaan dalam urutan Tab. Latihan UjianKu klasik tersedia di Pustaka dan tombol cepat yang terlihat jelas, tidak disembunyikan. Workspace guru memakai header/navigasi netral tersendiri: Beranda, Petualangan, Kelas — tanpa XP gamifikasi palsu untuk guru.

## Alur A — Pembuatan Mandiri

```mermaid
flowchart TD
  A["Beranda Learn"] --> B["Pilih topik atau unggah materi"]
  B --> C["Validasi sumber dan kuota"]
  C -->|valid| D["Antrekan job generate"]
  C -->|tidak valid| B
  D --> E["Validasi draft"]
  E -->|gagal| F["Coba lagi atau ubah input"]
  F --> B
  E -->|siap| G["Pratinjau draft buatan AI"]
  G --> H["Aktifkan revisi permanen"]
  H --> I["Buka peta perjalanan"]
  I --> J["Mainkan node"]
  J --> K["Simpan jawaban dan bukti"]
  K --> L["Umpan balik dan saran langkah berikutnya"]
  L --> I
```

## Alur B — Distribusi Guru ke Kelas

```mermaid
flowchart TD
  A["Guru membuat kelas"] --> B["Kode undangan"]
  B --> C["Siswa bergabung"]
  A --> D["Guru menyediakan sumber"]
  D --> E["Generate draft"]
  E --> F["Tinjau seluruh aktivitas bersama"]
  F -->|perlu perbaikan| G["Edit dan validasi ulang"]
  G --> F
  F -->|setujui revisi persis| H["Terbitkan ke kelas milik sendiri"]
  H --> I["Anggota membuka dunia terbit"]
  I --> J["Percobaan aktivitas dan bukti"]
  J --> K["Agregasi khusus lingkup kelas"]
  K --> L["Guru melihat progres kelas"]
```

Dunia kelas tidak boleh aktif sebelum diterbitkan oleh guru. Pengeditan setelah terbit membuat revisi dan penugasan baru; tautan percobaan lama tetap utuh. Kode undangan tidak memberi izin akses setelah keanggotaan dicabut.

## Alur C — Adaptasi & Misi Pemulihan

```mermaid
flowchart TD
  A["Jawaban ternilai"] --> B["Perbarui bukti topik"]
  B --> C{"Bukti cukup?"}
  C -->|belum| D["Kumpulkan observasi lanjutan"]
  C -->|cukup| E{"Di bawah ambang tinjau ulang?"}
  E -->|tidak| F["Lanjutkan jalur normal"]
  E -->|ya| G["Ambil soal cadangan disetujui atau generate pribadi"]
  G --> H["Tawarkan misi pemulihan beserta alasannya"]
  H --> I["Siswa memilih latihan atau lanjut"]
  I --> B
```

Gunakan kebijakan dan logika deterministik di dokumen 07, bukan LLM yang menentukan nilai. Jika soal pemulihan tidak tersedia, tawarkan baca ulang pelajaran / soal cadangan disetujui atau nyatakan tidak tersedia. Tidak ada generate tersembunyi di setiap klik.

## Contoh Copy UI (Bahasa Indonesia Utama)

- Mulai: “Ubah catatanmu jadi petualangan belajar.” / “Mulai petualangan”.
- Salah: “Hampir! Yuk, lihat kenapa.” Jangan pernah mengejek pelajar.
- Pemulihan: “Kamu masih sering keliru di Rantai Makanan. Coba misi singkat ini.” Jika bukti masih sedikit: “Kita butuh beberapa latihan lagi untuk mengenali topikmu.”
- Gagal generate: “Materi belum berhasil diproses. Coba lagi atau pilih materi lain.”
- Guru: “Tinjau 8 aktivitas sebelum dibagikan.” Tampilkan angka sisa nyata dari data.
- Kelas kosong: “Belum ada siswa yang bergabung. Bagikan kode kelas.”

## Interaksi dan Aksesibilitas

Seluruh aksi penting dapat diakses keyboard, target sentuh minimal 44px, fokus terlihat jelas, *live region* (`aria-live`) untuk progres asinkron dan umpan balik, tidak ada status yang hanya mengandalkan warna, serta daftar alternatif untuk peta grafis dan papan menjodohkan. Jangan bergantung pada drag-and-drop, suara, animasi, atau hover. Screen reader membaca judul node, status, dan aksi; ilustrasi dekoratif disembunyikan (`aria-hidden="true"`). Hormati pengaturan browser dan tombol toggle *reduced motion*. Pertahankan progres draft/percobaan pada navigasi aman; minta konfirmasi hanya untuk aksi destruktif atau submit akhir. Tampilkan skeleton hanya ketika data benar-benar memuat; selalu sediakan tombol coba lagi dan tampilan kosong.
