# 05 — Design System & Arah Visual

> **Desain sudah dikunci pada 24 Desember 2026.** Tampilan yang berlaku ada di [DESAIN_TERKUNCI.md](DESAIN_TERKUNCI.md). Bagian tipografi, radius, nama komponen, dan resep halaman di bawah adalah usulan awal; kalau beda, ikuti dokumen terkunci.

## Arah Kreatif: Penjelajah yang Ceria, Bukan Admin Sekolah

Inspirasi: sesi belajar singkat menyenangkan ala Duolingo, progres peta dunia ala game eksplorasi, serta kerapian struktur konten. Dilarang menjiplak tata letak, maskot, palet merek, ilustrasi, atau copy Duolingo. Bangun identitas original EduHub: kontrol membulat yang taktil, momen selebrasi ringan, copy yang hangat, dan tipografi bersih mudah dibaca. Menyenangkan untuk remaja tanpa terasa kekanak-kanakan bagi siswa SMA. Teacher Studio dibuat tenang dan efisien, berbagi identitas merek yang sama tanpa mekanik game.

### Panduan Karakter Pendamping Original

Karakter pendamping belajar original EduHub bernuansa ceria, hangat, dan ramah untuk pelajar SD, SMP, hingga SMA (boleh bergaya fantasi/eksplorasi ringan, namun **bukan** tema cyber/robot/IT dan dilarang menjiplak maskot Duolingo atau IP karakter mana pun). Konsep visual final disepakati Dzaki dan Hammad pada `D1`. Sediakan 5 ekspresi datar/vektor bersih: *idle/menyapa*, *berpikir*, *menyemangati*, *merayakan*, dan *istirahat*. Karakter bersifat dekoratif pendukung, bukan syarat memahami materi, serta tidak pernah dipakai untuk membuat siswa merasa bersalah. Simpan sebagai set SVG statis original di `public/eduhub/`.

### Sistem Visual Peta Petualangan (Fantasi Ringan & Universal Ala Duolingo)

Gunakan satu template **Peta Jalur Petualangan** (*Adventure Learning Path*) yang ceria, hangat, dan universal ala Duolingo — boleh memakai nuansa petualangan/fantasi ringan (misalnya pulau, lembah, taman, atau rute penjelajahan umum) agar terasa seru bagi **semua mata pelajaran SD, SMP, dan SMA** (Matematika, IPA, IPS, Bahasa, Sejarah, dll.) maupun catatan bebas, **tanpa menjerumus ke tema cyber, sirkuit, atau IT**. Setiap unit atau petualangan memilih palet warna aksen bersih dari token EduHub (`indigo`, `emerald`, `amber`, `sky`, `rose`). Visual peta bersifat ilustratif pendukung, tanpa 3D atau canvas game engine. Di mobile gunakan jalur vertikal berliku 2–3 posisi horizontal dengan label aman; di desktop gunakan jalur tengah dengan panel progres samping. Gunakan jalur SVG dekoratif bersih ditambah tombol `<button>` HTML asli untuk setiap pos belajar.

## Token Desain (Usulan; Wajib Audit Kontras)

| Token | Mode Terang (*Light*) | Mode Gelap (*Dark*, P1 kecuali lengkap) | Kegunaan |
|---|---|---|---|
| background | `#F7F7FF` | `#151527` | kanvas utama |
| surface | `#FFFFFF` | `#222238` | kartu / area player |
| text | `#24243A` | `#F3F2FF` | teks utama |
| muted | `#5A5D75` | `#B8B9D0` | teks sekunder |
| primary | `#6346D9` | `#A99AFF` | aksen interaktif utama |
| primary-pressed/shadow | `#4830A9` | `#7763D6` | kedalaman tombol taktil |
| primary-soft | `#EEE9FF` | `#332B55` | pilihan aktif / latar ilustrasi |
| success | `#167A4B` | `#71DDA3` | benar / selesai |
| success-soft | `#E5F8EB` | `#1A4230` | latar umpan balik benar |
| warning | `#8B530C` | `#FFD080` | perlu tinjau ulang |
| warning-soft | `#FFF1D8` | `#49361F` | latar tinjau ulang |
| danger | `#B52E47` | `#FF92A3` | error / salah |
| danger-soft | `#FFE8EC` | `#4B2533` | latar umpan balik salah |
| border | `#DADBEA` | `#41415C` | garis kartu / input |
| reward accent | `#F8B83E` | `#F8B83E` | bintang/ikon; wajib teks gelap di atas emas |

Gunakan variabel CSS semantik yang kompatibel dengan Tailwind 4. Warna di atas adalah usulan dan wajib diverifikasi rasio kontras WCAG AA: minimal `4.5:1` teks normal dan `3:1` teks besar/elemen kontrol. Hindari teks putih di atas lavender pucat atau kuning. Mode gelap bersifat opsional; bila dirilis, kedua mode wajib diaudit penuh.

**Tipografi:** Plus Jakarta Sans (display/judul), Inter atau system sans (isi); gunakan `next/font` atau aset self-hosted berlisensi yang kompatibel dengan lingkungan build. Berkarakter membulat ramah, bukan font kartun untuk isi teks. Skala ukuran `12/14/16/18/22/28/36/48px`; *line-height* `1.4–1.6` untuk isi, `1.15–1.3` untuk judul. Teks isi mobile minimal `16px`; pilihan kuis `16–18px`. Hindari teks referensi sumber terlalu kecil.

**Spasi & Bentuk:** Basis `4px` (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80`). Radius: `10px` input, `14px` tombol, `18px` kartu, `24px` panel hero/peta, *pill* hanya untuk label status kecil. Garis tepi `1–2px`. Bayangan tombol taktil utama `0 4px 0 <primary-pressed>`; saat ditekan `translateY(2px)` dengan bayangan mengecil. Bayangan halus di elemen lain. Grid konseptual: 4 kolom mobile, 8 tablet, 12 desktop; lebar konten maksimal `1200px`, player fokus `680px`. Verifikasi pada lebar `360, 390, 768, 1024, 1440px`.

## Daftar Komponen dan Perilakunya

| Komponen | Varian / perilaku |
|---|---|
| `AdventureButton` | primary/secondary/ghost/destructive, disabled/loading, fokus jelas, ikon+label; gaya taktil hanya di aksi utama |
| `WorldCard` | seni tema, judul, jumlah topik, label sumber, progres, tombol lanjut; tanpa tombol bersarang bentrok |
| `JourneyNode` | lesson/practice/challenge/recovery; status tersedia/aktif/selesai/tinjau ulang; ikon+label+status terbaca screen reader |
| `JourneyMap` | jalur latar SVG + tombol HTML asli; alternatif tampilan daftar berurutan; label responsif |
| `ProgressBar` | determinate (selesai/total) lengkap dengan atribut ARIA; indeterminate hanya bila total tak diketahui |
| `RewardPill` | XP/streak/bintang; ikon dekoratif + teks; XP tidak pernah disajikan sebagai nilai akademik |
| `PlayerShell` | progress atas, konten tengah, footer aksi lengket + *safe-area padding*; ramah keyboard |
| `AnswerOption` | idle/selected/correct/incorrect/disabled; target `>=44px`; umpan balik jelas; tanpa kunci sebelum Periksa |
| `MatchingBoard` | tap-untuk-memasangkan & kontrol keyboard, batal pasangan; tanpa drag-and-drop wajib |
| `FeedbackPanel` | teks ramah, penjelasan, referensi sumber bila ada, tombol lanjut; `aria-live="polite"`; bukan animasi goyang saja |
| `CompletionPanel` | XP diraih, ringkasan, CTA misi pemulihan; konfeti opsional; tombol tutup aksesibel |
| `Fox` | 13 gerak, daftarnya di [DESAIN_TERKUNCI.md](DESAIN_TERKUNCI.md); dekoratif atau deskriptif sesuai konteks |
| `GenerationStatus` | status faktual queued/running/validating/ready/failed, tombol coba lagi, dukung tinggal & kembali |
| `DraftEditor` | pratinjau sumber, editor item, validasi jawaban & penjelasan, konfirmasi tinjauan |
| `TeacherClassCard` | kode gabung, jumlah penugasan, denominator progres; bersih tanpa gamifikasi |
| `Empty/Error/Offline` | alasan jelas, langkah aksi berikutnya; tanpa angka placeholder palsu |

### Gerak (*Motion*) dan Suara

Transisi tombol/hover/fokus `150–220ms`, transisi kartu/halaman `250–350ms`, satu selebrasi singkat `500–900ms` saat penyelesaian pertama. Hindari gerakan terus-menerus atau parallax besar. Hormati `prefers-reduced-motion` dan tombol pengaturan pengguna; hilangkan konfeti dan efek geser saat pengurangan gerak aktif. Suara mati secara default (*opt-in*); tanpa audio autoplay. Konfeti hanya hiasan dan tidak boleh menunda navigasi. Hindari loop hadiah yang menghukum hari bolos.

### Resep Tata Letak Halaman

- **Landing:** hero ekspresif, judul besar, ilustrasi peta original, satu CTA utama menonjol; pintu masuk guru sekunder; screenshot hanya dari implementasi asli. Jelaskan tinjauan AI dan jenis dokumen secara jujur.
- **Beranda siswa:** progres ringkas & kartu lanjutkan di atas; daftar dunia belajar; latihan cepat; streak harian ringkas tidak mendominasi. Utamakan ruang napas (*whitespace*) dan ilustrasi bermakna.
- **Peta:** progres bab di atas; jalur visual di tengah dengan kontrol asli di DOM; di mobile satu kolom gulir dengan CTA bawah stabil tanpa menutupi node terakhir.
- **Player:** satu pertanyaan jelas, pilihan tersusun vertikal/grid sesuai panjang; footer Periksa lalu Lanjut; umpan balik di bawah pilihan; tanpa sidebar pengganggu.
- **Guru:** tinjauan 2 kolom di desktop, tab sumber/konten di mobile, tombol Terbitkan aktif hanya saat valid; dashboard kelas memakai kartu sederhana + tabel kecil dengan denominator nyata.

## Checklist Penerimaan Desain

Ilustrasi maskot & ikon original; nol aset jiplakan; nol teks terpotong atau scroll horizontal di mobile; fokus keyboard jelas; Menjodohkan jalan penuh via keyboard; screen reader mengumumkan umpan balik; benar/salah dibedakan dengan ikon + teks (bukan warna saja); kontras WCAG AA; mode gelap hanya jika lengkap; *reduced motion* berfungsi; state loading & gagal dirancang rapi; screenshot siswa & guru ditinjau. Catat aset yang belum selesai sebagai backlog jujur, bukan berpura-pura sudah ada.
