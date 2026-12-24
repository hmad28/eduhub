# 11 — Keamanan, Keselamatan & Privasi

## Model Ancaman (*Threat Model*)

**Aktor:** pengunjung tanpa login, pelajar, guru, akun diretas, dokumen unggahan berbahaya, respons penyedia AI tidak tepercaya, dan penyalahgunaan otomatis. **Aset:** teks sumber, data pelajar/anak, token auth, keanggotaan kelas, kunci jawaban, hasil belajar, API key, dan kuota. **Batas kepercayaan:** browser ↔ server ↔ database/penyedia AI ↔ job runner. Tidak ada akses DB langsung atau API key AI di klien. Perlakukan seluruh input klien dan output AI sebagai tidak tepercaya.

| Risiko | Kontrol & pengujian yang wajib ada |
|---|---|
| IDOR antar pelajar / kelas | Cek kepemilikan dan keanggotaan di server untuk setiap objek, tolak secara default; uji tukar ID di semua API dan RSC |
| Eskalasi hak akses | Cek kapabilitas di database, jalur pemberian aman, dilarang ubah peran lewat PATCH profil atau kode undangan; guru dicabut tidak bisa terbit |
| Kebocoran kunci jawaban | DTO siswa berbasis *allowlist*, tanpa kunci tersembunyi ter-serialisasi, tanpa kunci di log/cache/prefetch; inspeksi jaringan & HTML sebelum submit |
| Replay / race / farming XP | Transaksi DB + constraint unik + sesi permanen, skor & XP hanya di server; tes submit bersamaan (*concurrent*) |
| Prompt injection dari materi | Pemisah tegas sumber tidak tepercaya, output bertipe ketat, nol eksekusi tool, validasi + tinjauan guru; fixture uji berbahaya |
| Konten AI tidak aman | Konten sesuai usia, tolak sumber berbahaya/tak layak, fitur lapor/hapus, tinjauan guru wajib sebelum terbit kelas |
| XSS / markup berbahaya | Render teks biasa atau *allowlist* ter-sanitasi, nol `dangerouslySetInnerHTML` dari model, CSP teruji, tautan eksternal terkontrol |
| SQL injection | Kueri terparameterisasi Drizzle, filter & kolom sortir tervalidasi; nol SQL buatan model |
| Penyalahgunaan file unggahan | Validasi ukuran, MIME, dan *magic bytes*, batas dekompresi ZIP nyata, batas waktu/memori, tanpa makro/eksekusi/fetch eksternal |
| SSRF | Tanpa pengambilan URL jarak jauh di P0, matikan fetch eksternal pada parser; endpoint penyedia AI tetap |
| Brute force / penyalahgunaan | Perlindungan login (per email & per IP), kode undangan acak ter-hash, rate limit per IP/akun/global, header proxy tepercaya |
| Pembengkakan biaya AI | Kuota per pengguna & global, batas konkurensi, panjang output dibatasi, retry terukur, saklar matikan darurat |
| Kebocoran secret | Variabel env khusus server, rotasi kunci jika bocor, nol secret di klien/log/git, pisahkan secret staging & produksi |
| CSRF / penyalahgunaan sesi | Cookie `SameSite` + `Secure`, proteksi origin/CSRF untuk mutasi, nol mutasi via GET, validasi callback auth |
| Kebocoran cache data | Nol cache bersama untuk halaman/kunci privat; header `Cache-Control: private, no-store` pada respons sensitif |
| Penyalahgunaan scheduler | Endpoint runner job dilindungi secret khusus, rotasi secret, bukan runner publik, verifikasi lease token |
| Rantai pasok dependensi | Lockfile terkunci, `npm audit` rutin, patch CVE kritis/tinggi, nol eksekusi kode tidak tepercaya |

## Autentikasi dan Otorisasi

Gunakan ulang NextAuth hanya sesudah audit hashing password (`bcrypt` cost 12), pengaturan cookie/sesi, penautan akun OAuth, enumerasi akun, dan rate limit. Klaim peran di JWT bisa basi; seluruh mutasi sensitif wajib mengecek status kapabilitas (`user_capabilities`) dan keanggotaan kelas (`class_memberships`) langsung di database. Usulan pemberian mode guru P0: seed akun demo atau pemberian eksplisit oleh owner/admin; pendaftaran guru mandiri hanya dibuka setelah tinjauan privasi & penyalahgunaan. Satu akun boleh menjadi pelajar sekaligus guru, namun peran guru tidak otomatis memberi akses ke kelas milik guru lain. Guru hanya dapat mengakses kelas miliknya sendiri dan hasil aktivitas bersama di kelas tersebut — nol akses otomatis ke latihan/materi pribadi siswa. Kode undangan memakai nilai acak kriptografis (minimal 8 karakter dari alfabet tidak ambigu), disimpan sebagai digest ter-hash dengan secret server, ber-rate-limit, dapat dirotasi/dicabut/kedaluwarsa, dan tidak pernah dicatat mentah di log.

## Privasi Data Pelajar & AI

Target pengguna mencakup pelajar di bawah umur; hindari mengumpulkan tanggal lahir, alamat rumah, nomor telepon, NIS/NISN, data orang tua, atau lokasi kecuali mutlak diperlukan dan disetujui. Gunakan pengenal auth minimal dan nama tampilan saja. Tidak ada profil publik, papan peringkat yang bisa dibuka tanpa login, iklan tertarget, atau chat terbuka di P0. Chat hanya ada sebagai grup per kelas yang selalu diikuti gurunya; tidak ada pesan pribadi antar murid. Papan peringkat mingguan hanya untuk akun yang login, menyala otomatis, dan bisa dimatikan murid; isinya cuma nama panggilan (kata pertama dari nama), avatar hewan, tingkat kelas, dan XP. Penghitung trafik tidak memakai cookie, tidak menyimpan IP atau ID pengguna, dan sidik pengunjungnya berganti tiap hari. Dashboard superadmin menyamarkan email. Tampilkan pemberitahuan jujur: data apa yang disimpan, apa yang terlihat guru, pemrosesan AI, cara lapor/hapus, dan keterbatasannya. Untuk uji coba kelas nyata di sekolah, wajib meminta izin institusi/wali; untuk demo kompetisi gunakan akun sintetis fiktif. Kepatuhan hukum perlindungan data Indonesia (UU PDP) dan aturan khusus anak membutuhkan tinjauan legal tersendiri sebelum dipakai skala sekolah nyata.

**Minimalisasi data ke penyedia AI:** kirim hanya teks materi / potongan terkait dan jenjang pendidikan, jangan pernah kirim identitas siswa, daftar kelas, atau data pribadi lain. Tinjau ketentuan retensi/pelatihan data penyedia AI sebelum produksi. Peringatkan pengguna agar tidak mengunggah data pribadi rahasia atau materi berhak cipta tanpa izin. Sesuai pembaruan `Q13` (2026-12-21), penyimpanan file unggahan (media/avatar & dokumen materi PDF/DOCX/PPTX `<=10MB`) menggunakan **UploadThing** dengan verifikasi auth & kepemilikan di server, validasi MIME + magic bytes, `contentDisposition: "attachment"` untuk dokumen materi, penghapusan sinkron (`UTApi.deleteFiles`) saat materi/avatar/akun dihapus, dan tidak pernah membocorkan `storageKey` atau URL mentah di endpoint publik/daftar. Catatan paket gratis (terverifikasi 2026-12-23): UploadThing Free Tier menolak `acl: "private"` (`UPLOADTHING_PRIVATE_ACL=false` default; aktifkan `UPLOADTHING_PRIVATE_ACL=true` saat upgrade paket berbayar untuk ACL privat penuh). Selama memakai free tier, tampilkan peringatan jujur agar pengguna tidak mengunggah dokumen pribadi/PII rahasia.

**Grup chat kelas:** hanya anggota aktif yang bisa membaca, dicek ke database di tiap permintaan. Sesama murid cuma terlihat nama panggilan. Murid tidak bisa mengirim nomor HP, email, atau link; filter ini berbasis pola, jadi bisa saja ada yang lolos dan guru tetap perlu memantau. Murid bisa melaporkan pesan. Guru melihat laporan soal murid, menghapus pesan, membisukan murid, dan menutup chat. Laporan soal guru hanya terlihat superadmin. Superadmin tidak bisa membuka isi chat, kecuali pesan yang dilaporkan. Tindakan moderasi guru tercatat di `audit_events` tanpa isi pesan. Riwayat UjianKu hanya terlihat oleh pemilik akun, tidak oleh guru.

**Halaman publik:** `/privacy` dan `/terms`, isinya di `components/legal/content.ts`. Setiap perubahan data yang disimpan, penyedia layanan, atau siapa yang bisa melihatnya wajib ikut diubah di sana.

## Usulan Kebijakan Retensi (Perlu Persetujuan Owner)

- **Teks sumber pribadi:** disimpan hingga pengguna menghapus materi/akun atau sesuai masa retensi yang ditetapkan.
- **Konten kelas terbit:** dipertahankan selama penugasan aktif dan kebutuhan riwayat sah; arsip menyembunyikan akses baru dan mendukung permintaan penghapusan/redaksi.
- **Pesan chat kelas:** masa simpan belum ditetapkan; saat ini tersimpan sampai kelas atau akun dihapus. Perlu keputusan sebelum dipakai sekolah nyata.
- **Job gagal & data perantara:** hapus payload perantara sesudah status terminal; metadata operasional ditargetkan 30 hari.
- **Log & audit:** target 30–90 hari, hanya ID minimal tanpa isi materi atau kunci jawaban.
- **Penghapusan akun:** mencabut sesi dan keanggotaan, menghapus atau menganonimkan konten/riwayat pribadi sesuai kebijakan, serta menjelaskan jadwal pembersihan backup dan kontak dukungan sebelum deploy nyata.

## Integritas Pendidikan & Desain Sehat

Konten latihan AI bisa keliru; selalu beri label jelas konten buatan AI vs versi tertinjau guru. Guru dapat memperbaiki atau menarik versi terbit lewat revisi baru/arsip. Jangan pernah menuduh siswa mencontek dari data aktivitas. Nol nilai rapor resmi dari AI dan nol klaim *proctoring*. Nol hukuman karena streak putus atau jawaban salah. Nol nyawa berbayar, loot box, notifikasi memaksa, atau rasa bersalah. Siswa bebas mematikan suara dan animasi. Jelaskan ambang bukti secara jujur tanpa label kecerdasan mutlak.

## Verifikasi Keamanan Sebelum Rilis

Jalankan matriks akses lintas pengguna/kelas, tes anggota dicabut, tes submit/XP/job bersamaan, inspeksi kebocoran kunci di jaringan & HTML, uji file/output AI berbahaya, tes rate limit, tes XSS/CSRF, pemindaian secret, `npm audit`, serta uji backup & restore staging. Perbaiki seluruh temuan kritis dan tinggi sebelum deploy demo P0. Jika muncul insiden, matikan feature flag generate/guru segera, cabut kunci/sesi terdampak, simpan log aman, dan laporkan ke owner.
