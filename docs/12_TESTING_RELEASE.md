# 12 — Pengujian, Gerbang Kualitas & Rilis

## Strategi Pengujian

Gunakan runner tes kompatibel (`node --test` eksisting; Playwright opsional untuk E2E). Pakai database tes terisolasi dan adapter Gemini palsu deterministik untuk CI rutin, ditambah smoke test live beranggaran terbatas. Jangan pernah memakai data siswa nyata. Buat seed akun fiktif berulang (guru, siswa 1, siswa 2, akun luar/outsider) dan satu materi demo original dengan kredensial terpisah dari env lokal. Uji rute UjianKu klasik sebelum refaktor sebagai baseline.

| ID Tes | Skenario | Hasil yang diharapkan |
|---|---|---|
| T01 | Latihan klasik tamu/login generate → submit → uji ulang | Kebijakan dan hasil lama tidak berubah |
| T02 | Refresh halaman ujian klasik / tantangan akhir | Tenggat tidak berubah, kebijakan jawaban tetap, nol kunci bocor |
| T03 | Submit ujian / tantangan bersamaan (*concurrent*) | Tepat satu hasil dinilai; progres terekonsiliasi sekali |
| T04 | File format salah / >10MB / kosong / korup | Penolakan aman, tanpa data materi/job hantu |
| T05 | Sumber valid → generate petualangan | Job persisten, 3–5 topik tervalidasi, draft siap main |
| T06 | JSON AI rusak, graf topik siklik, kunci/referensi hilang | Ditolak/diperbaiki terbatas, tidak pernah terbit draft rusak |
| T07 | Penyedia timeout/429/5xx, worker crash | Backoff & pemulihan lease, gagal terminal sesudah batas; nol draft ganda |
| T08 | Permintaan generate ganda, retry sesudah timeout | Satu job logis sama, tanpa kerja/biaya ganda |
| T09 | Aktifkan draft pribadi lalu main PG, Benar/Salah, Menjodohkan | Penilaian benar, umpan balik muncul, peta tersimpan |
| T10 | Refresh/buka ulang aktivitas mini yang sudah selesai | Hasil sama muncul, tanpa duplikasi XP |
| T11 | Submit aktivitas bersamaan (*concurrent*) | Satu hasil permanen, satu hadiah XP, bukti topik konsisten |
| T12 | Bukti topik 0 / 1 / 3 item dan ambang skor | Label status & ukuran sampel benar; nol klaim penguasaan palsu |
| T13 | Pemulihan sesudah jawaban salah & saat cadangan habis | Varian baru muncul; fallback pelajaran aman atau job pribadi saja |
| T14 | Batas zona waktu XP/streak dan tanggal duplikat | Nol hadiah/hari ganda, belajar tidak pernah terblokir |
| T15 | Guru buat kelas, rotasi undangan, siswa gabung dua kali | Peran pemilik/siswa benar, kode lama mati, keanggotaan unik |
| T16 | Terbitkan draft belum ditinjau / revisi usang / tidak valid | Ditolak (`409`/`422`); revisi persis yang ditinjau diterima |
| T17 | Edit petualangan sesudah diterbitkan | Membuat revisi baru, percobaan lama tetap terikat versi lama |
| T18 | Progres kelas tanpa percobaan & dengan hasil campuran | Denominator akurat, siswa belum coba bukan skor nol palsu |
| T19 | Orang luar menukar ID untuk membaca draft / kunci jawaban | Ditolak (`403`/`404`); nol kebocoran data pribadi atau kunci |
| T20 | Cabut akses siswa kelas sesudah sesi dimulai | Akses objek terproteksi lanjutan langsung ditolak |
| T21 | Guru mencoba mengakses riwayat pribadi siswa / kelas guru lain | Ditolak |
| T22 | Sumber berbahaya / HTML / zip bomb / prompt injection | Nol eksekusi, penolakan/rendering aman |
| T23 | Navigasi keyboard penuh, Menjodohkan keyboard, *reduced motion* | Seluruh alur jalan tanpa mouse maupun animasi |
| T24 | Viewport `360/390/768/1024/1440px` & jaringan lambat | Nol overflow horizontal, CTA terlihat, loading/error jelas |
| T25 | Hapus sumber pribadi / arsip publikasi kelas | Retensi sesuai kebijakan, data klasik tidak rusak |
| T26 | Migrasi DB kosong + salinan fixture lama, rollback flag | Data lama utuh, app sukses build, rute klasik tetap hidup |
| T27 | Rate limit & autentikasi endpoint scheduler | Mengembalikan `429`/ditolak; nol panggilan AI bebas |
| T28 | Lapor masalah soal dan alur perbaikan | Laporan terotorisasi, nol kebocoran publik, perbaikan via revisi baru |

## Suite Unit Test

Skema Zod dan validasi DAG topik; deduplikasi pertanyaan & hash kanonis; penilaian PG, Benar/Salah, dan Menjodohkan; jendela bukti topik; pemilihan rekomendasi pemulihan; kunci peristiwa XP dan tanggal lokal; kebijakan izin (`lib/authz`); transisi status job; proyeksi DTO tanpa kunci. Selalu uji nilai batas dan input cacat, bukan sekadar jalur bahagia.

## Tes Integrasi & E2E

Tes transaksi DB nyata untuk penulisan bersamaan, constraint unik, pembekuan publikasi, gabung kelas, kepemilikan konteks, pemulihan lease, dan rekonsiliasi Tantangan Akhir. E2E jalur inti mandiri dan kelas guru, regresi UjianKu klasik, serta mobile/keyboard. Untuk smoke test live penyedia AI, uji 1 sumber valid + 1 sumber tidak valid; catat latensi aktual dan estimasi token. Periksa kualitas soal hasil generate secara manual — jangan pernah menyamakan validitas skema JSON dengan akurasi materi.

## Checklist Kualitas

- Jalankan `npm run lint`, `npx tsc --noEmit`, `npm run build`, dan `npm test`; catat perintah eksak, ringkasan hasil, dan kegagalan nyata.
- Tinjau UI di ponsel nyata atau emulasi perangkat, ambil tangkapan layar layar inti: landing, beranda siswa, peta, umpan balik benar/salah, selesai, tinjau draft, dashboard kelas, dan error generate.
- Cek kontras WCAG AA, fokus keyboard, label aksesibel, *reduced motion*, dan pastikan tidak ada tombol mati tanpa penjelasan. Verifikasi nol overflow horizontal, nol hydration error, nol progres palsu.
- Inspeksi respons jaringan dan HTML agar nol kunci jawaban atau konten khusus guru bocor. Cek log bersih tanpa data pribadi, pesan error aman, dan feature flag berfungsi.
- Ukur performa baca dingin/hangat, jaringan lambat, dan polling status generate; dokumentasikan angka nyata.

## Observabilitas

Gunakan log terstruktur: `requestId`, ID aktor pseudonim bila perlu, nama operasi, status/kode error, latensi; untuk job catat `jobId`, tahap, percobaan, model AI, jumlah token bila tersedia, dan hasil validasi. **Dilarang mencatat prompt mentah, teks materi, jawaban/kunci, atau secret.** Pantau tingkat sukses/gagal job, latensi p50/p95, kedalaman antrean/lease kedaluwarsa, konflik submit, estimasi biaya AI, dan pencegahan duplikasi XP. Tidak perlu memasang vendor observabilitas berbayar khusus kompetisi.

## Checklist Rilis & Rollback

1. Owner menyetujui ruang lingkup dan keputusan terbuka; aturan kompetisi dikonfirmasi terpisah.
2. Backup/snapshot DB, jalankan migrasi aditif di staging, uji pada DB kosong dan salinan fixture. Seed data demo sintetis.
3. Deploy preview dengan flag guru & generate nonaktif; uji smoke UjianKu klasik. Aktifkan flag staging lalu uji alur EduHub baru dan 1 generate live dalam kuota.
4. Tinjau temuan keamanan dan tangkapan layar, siapkan daftar keterbatasan jujur. Owner menyetujui deploy produksi secara eksplisit; jalankan migrasi teraudit sesuai urutan.
5. Pantau sistem; jika bermasalah, matikan feature flag baru atau revert kode ke versi stabil sambil mempertahankan tabel aditif agar data aman. Rollback destruktif hanya boleh atas persetujuan owner dari backup terverifikasi.

**Pemblokir rilis:** publikasi kelas tanpa tinjauan, kebocoran kunci jawaban, bug isolasi tenant, migrasi destruktif, rusaknya ujian klasik, gagalnya skenario demo, atau ketidakjelasan izin penggunaan ulang di kompetisi. Jika AI eksternal sedang gangguan saat demo, tampilkan demo seed berlabel jujur tanpa mengklaim generate live sedang berjalan.
