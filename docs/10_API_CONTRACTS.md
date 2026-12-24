# 10 — Usulan Kontrak API

Ikuti konvensi penamaan yang rapi. Ini adalah kontrak target (TO-BE), bukan klaim rute yang sudah ada. Server Actions boleh membungkus layanan yang sama asalkan setiap titik masuk menegakkan otorisasi yang sama persis. Seluruh input JSON wajib divalidasi (Zod ketat); ID bersifat buram (`uuid`), paginasi dibatasi. Jangan pernah menerima peran pengguna atau kepemilikan kelas dari klien. Jangan pernah membocorkan secret atau kunci jawaban lewat hidrasi React maupun prefetch.

## Konvensi Umum

- **Sukses:** `{ "data": ... }`
- **Error:** `{ "error": { "code": "INVALID_INPUT", "message": "...", "requestId": "...", "fieldErrors": {} } }` dengan pesan lokal yang aman (tanpa stack trace atau output mentah model).
- **Kode status HTTP:** `200` baca/aksi sinkron, `202` pembuatan job, `400` input salah, `401` belum login, `403` tidak punya kapabilitas/izin, `404` tidak ditemukan atau tidak berhak mengakses (cegah enumerasi ID), `409` konflik revisi usang / idempotensi, `413` file terlalu besar, `422` konten/ekstraksi tidak valid, `429` batas kuota (`Retry-After`), `503` penyedia AI sementara tidak tersedia.
- Gunakan `Idempotency-Key` atau `requestId` untuk mutasi yang dapat diulang; ikatkan ke `(actor, operation, request_hash)`.

## Daftar Endpoint Baru EduHub

| Method & Path | Permintaan / perilaku | Respons / akses |
|---|---|---|
| `POST /api/upload` (lama) | Multipart file <=10MB; pertahankan endpoint & kebijakan lama | ID materi, status/panjang ekstraksi; khusus pemilik |
| `GET /api/materials`, `DELETE /api/materials/:id` | Daftar / hapus materi milik sendiri (bila tidak terkunci publikasi) | Daftar ringkas / konfirmasi hapus; khusus pemilik |
| `POST /api/adventures/generate` | `materialId` XOR `topic`; jenjang, kelas?, bahasa, tema, `requestId` | `202` `jobId`/`state`; wajib login, sumber milik sendiri |
| `GET /api/generations/:id` | Polling status job | `state`, `stage`, error aman, `resultVersionId` bila siap; khusus pembuat |
| `POST /api/generations/:id/retry` | `requestId` baru untuk kegagalan yang bisa diulang | `202` job; pemilik & cek kuota; cegah job aktif ganda |
| `POST /api/generations/:id/cancel` | Pembatalan kooperatif | Status job; khusus pemilik |
| `GET /api/adventures/:id/draft` | `versionId` opsional | Draft lengkap termasuk kunci khusus pemilik/editor; `Cache-Control: private, no-store` |
| `PATCH /api/adventures/:id/draft` | `versionId`, `expectedRevision`, edit bertipe | Nomor revisi baru + status validasi; pemilik, hanya draft belum terbit |
| `POST /api/adventures/:id/activate` | `versionId`, `expectedRevision`, `requestId` | ID konteks belajar pribadi; pemilik; mengunci versi permanen |
| `GET /api/learning-contexts` | Filter pribadi/kelas + cursor | Ringkasan terotorisasi; nol kunci jawaban |
| `GET /api/learning-contexts/:id/map` | ID konteks | Node publik terkunci, progres, dan rekomendasi langkah berikutnya; pemilik/anggota |
| `POST /api/learning-contexts/:id/sessions` | `nodeId` XOR `recoveryId`, `requestId` | ID sesi, konten publik, URL tantangan bila relevan; pemilik/anggota |
| `GET /api/activities/:id` | ID sesi | Payload item publik atau hasil final sendiri; cek kepemilikan & keanggotaan |
| `POST /api/activities/:id/submit` | Jawaban per ID item atau konfirmasi baca pelajaran, `requestId` | Skor/umpan balik mini-game, hasil XP, progres terbaru; aktor sah, idempoten |
| `GET /api/learning-contexts/:id/progress` | ID konteks | Hitungan bukti per topik, rekomendasi berikutnya, status selesai; khusus pelajar |
| `POST /api/learning-contexts/:id/recovery` | `topicId` atau `recommendationId`, `requestId` | ID misi pemulihan siap, antrean job pribadi, atau fallback pelajaran; cek kebijakan |
| `POST /api/classes` | `name`, `description?`, `requestId` | ID kelas; butuh kapabilitas guru, membuat keanggotaan pemilik atomik |
| `POST /api/classes/:id/invites/rotate` | `requestId`, masa berlaku opsional | Satu kode gabung baru; guru pemilik, mencabut kode lama atomik |
| `POST /api/classes/join` | `code`, `requestId` | Keanggotaan kelas; wajib login, rate-limit ketat, tidak pernah memberi hak guru |
| `GET /api/classes` | Lingkup kepemilikan / keanggotaan | Kartu kelas; siswa tidak melihat daftar anggota lain |
| `POST /api/classes/:id/publications` | `adventureId`/`versionId`, `expectedRevision`, `reviewConfirmed`, `requestId` | ID publikasi & versi terkunci; pemilik kelas + pemilik draft + validasi lulus |
| `POST /api/classes/:id/publications/:pubId/start` | `requestId` | ID konteks belajar kelas; anggota aktif, publikasi belum diarsipkan |
| `GET /api/classes/:id/publications/:pubId/progress` | `cursor`, `limit` | Daftar progres siswa & agregasi bukti kelas dengan denominator nyata; khusus guru pemilik |
| `POST /api/classes/:id/members/:userId/revoke` | `requestId` | Pencabutan keanggotaan; guru pemilik; tidak bisa mencabut diri sendiri lewat endpoint siswa |
| `POST /api/classes/:id/publications/:pubId/archive` | `requestId` | Arsip publikasi; pemilik, memblokir sesi baru |
| `POST /api/issues` | `versionId`, `itemId?`, `reason`, `note?` | ID laporan; pembaca terotorisasi; ber-rate-limit |
| `GET /api/me/rewards` | — | Total XP, streak hari lokal, riwayat terbaru; akun sendiri |
| `PATCH /api/me/preferences` | `locale`/`timezone`/`reducedMotion`/`soundEnabled` | Preferensi terbaru; akun sendiri |
| `DELETE /api/adventures/:id` | Konfirmasi, `requestId` opsional | Hapus petualangan pribadi atau arsip jika sudah terbit; pemilik + info retensi |
| `GET /api/me/profile`, `PATCH /api/me/profile` | `educationLevel` + `grade`, `leaderboardVisible` | Jenjang, kelas, dan pilihan ikut peringkat; akun sendiri |
| `GET /api/leaderboard` | `scope=class\|grade\|all`, `classroomId` untuk `class` | Sepuluh teratas, baris di sekitar murid, dan selisih XP; login, `class` khusus anggota |
| `POST /api/activities/:id/check` | `answer` satu soal | Umpan balik satu soal latihan; jawaban pertama terkunci; ditolak untuk tantangan akhir |
| `POST /api/generations/:id/advance` | - | Menjalankan paling banyak satu tahap job milik sendiri lalu mengembalikan statusnya |
| `GET /api/adventures` | - | Petualangan buatan sendiri beserta status draftnya |
| `GET /api/classes/:id` | - | Rincian kelas dan tugasnya; anggota atau guru pemilik |
| `POST /api/traffic` | `path`, `referrer` | Selalu `204`; hanya permintaan dari situs sendiri, bot diabaikan, tanpa cookie |
| `GET /api/admin/overview` | `days=7\|30\|90` | Trafik, pengguna baru, jumlah guru, kelas, dan murid, serta laporan chat; khusus `superadmin`, selain itu `404` |
| `POST /api/admin/chat-reports/:messageId` | `action=delete\|dismiss` | Menutup laporan chat; khusus `superadmin` |
| `GET /api/me/exams` | - | Riwayat UjianKu milik sendiri: ringkasan, rata-rata per mapel, konsep yang sering salah, dan 100 ujian terakhir |
| `GET /api/classes/:id/chat` | `before` (ID pesan) | 50 pesan per halaman; hanya anggota aktif, selain itu `404` |
| `POST /api/classes/:id/chat` | `id`, `body` | Kirim pesan; idempoten lewat `id`; 15 pesan per menit; kontak dan link dari murid ditolak |
| `PATCH /api/classes/:id/chat` | `enabled` | Buka atau tutup chat; guru pemilik saja |
| `POST /api/classes/:id/chat/read` | - | Tandai sudah dibaca |
| `DELETE /api/classes/:id/chat/:messageId` | - | Pesan sendiri, atau semua pesan bagi guru pemilik |
| `POST /api/classes/:id/chat/:messageId/report` | `reason` | Laporkan pesan orang lain |
| `POST /api/classes/:id/chat/:messageId/dismiss` | - | Guru menutup laporan soal murid; laporan soal dirinya tidak terlihat dan tidak bisa ditutup |
| `PATCH /api/classes/:id/members/:userId/chat` | `muted` | Bisukan murid; guru pemilik saja |
| `POST /api/internal/jobs/run` | Header secret scheduler, ukuran batch terbatas | Ringkasan tahap diproses; tidak dapat diakses pengguna umum |

Rute UjianKu lama (`/api/generate-questions`, `/api/exams/:id/submit`, retake, results, stats, auth) tetap mempertahankan kontrak respons `{ success: true, data }` / `{ error }` agar 100% kompatibel mundur. Untuk finalisasi Tantangan Akhir yang tertaut, simpan penyelesaian dan progres tepat satu kali melalui transaksi adapter atau rekonsiliasi persisten tanpa penilaian ulang atau XP ganda.

## Contoh Payload (Usulan)

Permintaan generate petualangan:
```json
{"source":{"kind":"material","materialId":"mat_123"},"educationLevel":"SMP","grade":8,"language":"id","theme":"emerald","requestId":"req-001"}
```

Respons antrean job (`202`):
```json
{"data":{"jobId":"job_001","state":"queued","stage":"outline"}}
```

Respons aktivitas publik sebelum submit (tanpa kunci jawaban):
```json
{"data":{"sessionId":"s_001","kind":"practice","items":[{"id":"item_01","kind":"mcq","prompt":"Organisme mana yang berperan sebagai produsen dalam ekosistem?","options":[{"id":"a","text":"Tumbuhan hijau"},{"id":"b","text":"Kelinci"},{"id":"c","text":"Jamur pengurai"}]}]}}
```

Permintaan & respons submit aktivitas:
```json
{"answers":[{"itemId":"item_01","optionId":"b"}],"requestId":"req-submit-001"}
```

```json
{"data":{"sessionId":"s_001","state":"finalized","score":{"numerator":0,"denominator":1},"feedback":[{"itemId":"item_01","correct":false,"correctOptionId":"a","explanation":"Tumbuhan hijau membuat makanan sendiri lewat fotosintesis sehingga berperan sebagai produsen."}],"xpAwarded":10,"recommendation":{"topicId":"topic_produsen","reason":"incorrect_response","kind":"optional_review"}}}
```

Contoh memakai ID fiktif. Kunci umpan balik hanya keluar setelah submit mini-game, tidak pernah saat Tantangan Akhir berlangsung. Jawaban Menjodohkan harus menyertakan setiap kunci kiri tepat sekali dengan kunci kanan valid yang unik. Field tidak dikenal wajib ditolak. Konfirmasi selesai pelajaran tidak menerima skor atau XP dari klien. Endpoint draft guru mengembalikan payload lengkap khusus pemilik; DTO publik dipisahkan secara ketat memakai *allowlist*.

## Aturan Konkurensi & Status

- Retry start dengan `requestId` sama mengembalikan sesi yang sama; pengulangan sengaja memakai `requestId` baru.
- Submit memakai row lock atau *atomic compare-and-set*; satu transaksi menulis hasil item, progres node, bukti topik, dan hadiah XP. Retry payload sama pada sesi final mengembalikan hasil tersimpan; payload bertentangan mengembalikan `409`.
- Publikasi mewajibkan `expectedRevision` persis dan `reviewConfirmed` terikat revisi tersebut dalam satu transaksi pembekuan; revisi usang mengembalikan `409`. Rotasi undangan mencabut kode lama secara atomik.
- Pencabutan keanggotaan kelas langsung menolak akses objek terproteksi pada permintaan berikutnya meskipun token sesi JWT masih aktif; pengarsipan menolak mulai baru (kebijakan sesi berjalan dicatat di dokumen 15).
- Seluruh daftar memakai batas `limit` (default 20, maks 100), cursor buram, dan urutan deterministik — nol SQL atau kolom sortir bebas dari input pengguna.
