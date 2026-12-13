# 01 — Pernyataan Masalah & Validasi

## Masalah dan Hipotesis (Bukan Fakta yang Sudah Terbukti)

| ID | Target / kebutuhan utama | Alternatif saat ini | Celah yang dihipotesiskan | Respons EduHub |
|---|---|---|---|---|
| H1 | Siswa ingin mulai mengulang materi dari catatan guru | PDF, video, AI tutor, UjianKu klasik | Materi sering pasif atau terasa terlalu padat | Misi singkat terstruktur yang dibuat dari sumber |
| H2 | Siswa ingin tahu topik apa yang harus dilatih berikutnya | Skor akhir, pembahasan, tutor | Skor mentah saja belum tentu menunjuk langkah latihan berikutnya | Bukti per topik + rekomendasi misi pemulihan |
| H3 | Guru ingin membagikan aktivitas menarik dengan cepat | Kuis LMS, buat game manual, alat AI | Merancang banyak jenis aktivitas menyita banyak waktu | Generate satu draft siap tinjau, terbitkan sekali |
| H4 | Siswa tanpa LMS sekolah tetap butuh akses latihan | Alat publik, belajar mandiri | Pendaftaran institusi menimbulkan hambatan yang tidak perlu | Mode Mandiri (*Independent*) |
| H5 | Guru ingin tahu siapa yang butuh bantuan | Buku nilai, observasi manual | Merekap pola kesalahan per topik memakan tenaga | Progres kelas otomatis dari aktivitas bersama |

Tidak ada klaim bahwa sebagian besar sekolah tidak punya LMS, bahwa siswa pemakai AI berbuat curang, atau bahwa ujian konvensional gagal mengukur pembelajaran. Ujian yang ada dan keahlian guru tetap valid. Peluang utamanya ada pada pengalaman belajar sukarela dan efisiensi penyiapan materi, bukan menggantikan ujian terawasi.

## Persona Utama

- **Pelajar mandiri (mis. kelas XII):** belajar dari catatan sendiri lewat ponsel atau laptop, menginginkan latihan singkat menjelang UAS; tidak sabar menghadapi onboarding yang berbelit.
- **Pelajar kelas:** mengikuti materi yang dibagikan guru, ingin langkah berikutnya jelas dan umpan balik bersifat pribadi; bisa memiliki koneksi lambat atau kebutuhan aksesibilitas.
- **Guru:** sudah punya PDF/PPT, waktu persiapan terbatas, membutuhkan kendali penuh atas materi yang dibagikan ke kelas. Tidak diharapkan belajar *prompt engineering*, otomasi drag-and-drop, atau desain game.
- **Fasilitator / juri:** menginginkan masalah yang jelas, prototipe hidup yang benar-benar bekerja, serta bukti jujur — bukan sekadar banyaknya fitur.

## Protokol Riset

Rekrut sampel kecil (*convenience sample*), disarankan 5–8 siswa dan 2–4 guru dari konteks yang tersedia; perluas bila memungkinkan. Dapatkan izin sekolah/wali bila relevan dan jangan mengumpulkan nomor induk siswa asli, nilai rapor asli, atau data sensitif untuk demo kompetisi. Gunakan catatan anonim, partisipasi sukarela, dan tidak ada rekaman tanpa persetujuan.

Wawancara guru: ceritakan sesi persiapan mengajar terakhir; file/alat apa yang dipakai; bagian mana yang paling menyita waktu; bagaimana cara meninjau soal buatan AI; hal apa yang membuat guru menolak memakai aplikasi baru? Wawancara siswa: ceritakan persiapan ujian terakhir, apa yang membuat berhenti belajar, bagaimana cara tahu topik mana yang perlu diulang, dan apakah elemen game membantu atau justru mengganggu. Hindari pertanyaan mengarahkan seperti *"Apakah Anda suka LMS gamifikasi AI kami?"*.

### Uji Tugas Perbandingan (*Comparative Task Test*)

Tugas A: siapkan aktivitas latihan 5 soal dan alur belajar singkat dari materi sintetis yang sama memakai cara saat ini. Tugas B: kerjakan tugas setara di EduHub. Acak/tukar urutan bila memungkinkan; catat waktu total termasuk koreksi, masalah kualitas, jumlah langkah, dan tingkat penyelesaian. Bandingkan sesi belajar individu pada topik/kesulitan sama; ukur penyelesaian dan kemudahan pakai langsung. Penilaian ulang dengan soal baru di hari berbeda (bila memungkinkan dan disetujui) dapat memberi bukti awal retensi; uji coba kecil tidak dapat mengklaim pembuktian kausal peningkatan belajar.

| Metrik | Definisi | Target awal / hipotesis |
|---|---|---|
| Waktu persiapan guru | Median menit dari materi hingga aktivitas kelas disetujui & siap main termasuk perbaikan | 30% lebih cepat dari cara saat ini |
| Beban tinjauan guru | Menit yang dipakai mengoreksi draft AI; jumlah kesalahan soal | Laporkan terpisah; jangan sembunyikan pekerjaan koreksi |
| Waktu ke aksi pertama | Mulai onboarding sampai menjawab aktivitas pertama (dunia pra-generate) | < 2 menit |
| Keberhasilan generate | Draft valid siap main / total percobaan pada kumpulan fixture | >= 90% pada uji coba terkendali; bukan SLA |
| Penyelesaian siswa | Perjalanan selesai / perjalanan dimulai | Amati, target >= 70% di uji coba |
| Relevansi pemulihan | Peninjau setuju topik rekomendasi sesuai bukti jawaban | >= 80% pada kasus uji berlabel |
| Kebergunaan (*usability*) | Peserta menyelesaikan tugas inti tanpa bantuan | >= 80% pada uji coba kecil |
| Aksesibilitas | Jalur keyboard, kontras, reduced motion | Nol masalah pemblokir di alur P0 |

Catat angka mentah, pengaturan uji, median/rentang, umpan balik peserta, kegagalan, dan keterbatasan. Jangan pernah memalsukan metrik atau menyajikan data contoh sebagai data nyata. Keputusan: jika waktu tinjauan guru justru lebih lama dari penghematannya, sederhanakan alat guru; jika siswa lebih nyaman dengan latihan biasa, pertahankan jalur UjianKu klasik tetap menonjol. Jika kualitas konten AI kurang memadai, kurangi jenis aktivitas dan gunakan materi demo terkurasi dengan label jujur.
