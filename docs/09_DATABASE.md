# 09 — Desain Database Logis (Usulan)

Jangan menyalin nama tabel secara buta. Selalu sesuaikan dengan skema Drizzle, tipe ID (`uuid`), dan batasan aktual di `lib/db/schema.ts` (lihat `docs/IMPLEMENTATION_AUDIT.md`). Gunakan `timestamptz` untuk stempel waktu instan dan `date` untuk tanggal kalender lokal streak pada seluruh tabel baru. Utamakan relasi ternormalisasi ditambah `jsonb` terbatas untuk konten bertipe. Seluruh kueri pribadi harus dibatasi kepemilikannya; tidak ada berbagi materi publik di P0.

## Diagram Relasi Entitas (ERD)

```mermaid
erDiagram
  USERS ||--o{ MATERIALS : memiliki
  USERS ||--o{ ADVENTURES : memiliki
  USERS ||--o{ CLASSROOMS : mengajar
  USERS ||--o{ CLASS_MEMBERSHIPS : bergabung
  CLASSROOMS ||--o{ CLASS_MEMBERSHIPS : berisi
  ADVENTURES ||--o{ ADVENTURE_VERSIONS : revisi
  ADVENTURE_VERSIONS ||--o{ TOPICS : mendefinisikan
  ADVENTURE_VERSIONS ||--o{ NODES : mendefinisikan
  TOPICS ||--o{ ITEMS : menandai
  NODES ||--o{ NODE_ITEMS : memuat
  ITEMS ||--o{ NODE_ITEMS : ditugaskan
  CLASSROOMS ||--o{ CLASS_PUBLICATIONS : menerbitkan
  ADVENTURE_VERSIONS ||--o{ CLASS_PUBLICATIONS : mengunci
  USERS ||--o{ LEARNING_CONTEXTS : mengikuti
  ADVENTURE_VERSIONS ||--o{ LEARNING_CONTEXTS : mengunci
  CLASS_PUBLICATIONS o|--o{ LEARNING_CONTEXTS : melingkupi
  LEARNING_CONTEXTS ||--o{ ACTIVITY_SESSIONS : percobaan
  LEARNING_CONTEXTS ||--o{ NODE_PROGRESS : melacak
  LEARNING_CONTEXTS ||--o{ TOPIC_EVIDENCE : melacak
  LEARNING_CONTEXTS ||--o{ RECOVERY_MISSIONS : merekomendasikan
  USERS ||--o{ XP_LEDGER : memperoleh
  USERS ||--o{ LEARNING_DAYS : mencatat
```

## Daftar Tabel dan Batasan

| Entitas | Kolom inti | Kunci / catatan |
|---|---|---|
| `users` (lama) | `id (uuid)`, kolom auth lama | pakai ulang; jangan pernah bocorkan hash password |
| `user_capabilities` | `user_id`, `capability`, `granted_at`, `granted_by nullable` | `PK(user_id, capability)`; kebijakan pemberian hak guru |
| `user_preferences` | `user_id`, `locale`, `timezone`, `reduced_motion`, `sound_enabled` | `PK(user_id)`; timezone valid (`Asia/Jakarta`), suara default `false` |
| `materials` (lama) | `id (uuid)`, `user_id`, `text_content`, `char_count` | kepemilikan ketat; file mentah dikelola via UploadThing privat (`Q13`, kolom `storage_key` pada migrasi `0009`) |
| `source_snapshots` | `id`, `owner_id`, `material_id nullable`, `kind`, `title`, `text nullable`, `segments JSONB`, `hash`, `created_at` | snapshot ekstraksi permanen bersegmen atau metadata topik; batas panjang jelas |
| `classrooms` | `id`, `owner_id`, `name`, `description`, `archived_at`, `created_at` | indeks `owner_id`; satu guru pemilik di P0 |
| `class_invites` | `id`, `classroom_id`, `code_digest`, `expires_at`, `revoked_at` | digest unik; satu kode aktif per kelas via transaksi/partial constraint |
| `class_memberships` | `classroom_id`, `user_id`, `role`, `joined_at`, `revoked_at` | `PK(classroom_id, user_id)`; keanggotaan pemilik dibuat atomik; anggota dicabut langsung kehilangan akses |
| `adventures` | `id`, `owner_id`, `title`, `archived_at`, `created_at` | indeks pemilik; keluarga logis petualangan |
| `adventure_versions` | `id`, `adventure_id`, `version_no`, `source_snapshot_id`, `state`, `language`, `theme`, `schema_version`, `revision_no`, `reviewed_by nullable`, `reviewed_at nullable`, `reviewed_revision nullable`, `created_at` | unik `(adventure_id, version_no)`; edit draft menaikkan `revision_no`; aktivasi/terbit mengunci versi permanen |
| `topics` | `id`, `version_id`, `key`, `title`, `objective`, `source_refs JSONB`, `sort_order` | unik `(version_id, key)` |
| `topic_edges` | `version_id`, `prerequisite_topic_id`, `topic_id` | pasangan unik; validasi versi sama & graf asiklik (DAG) |
| `nodes` | `id`, `version_id`, `topic_id nullable`, `kind`, `title`, `sort_order`, `lesson_blocks JSONB`, `required` | unik `(version_id, sort_order)`; tantangan akhir boleh tanpa satu topik tunggal |
| `items` | `id`, `version_id`, `topic_id`, `kind`, `public_payload JSONB`, `answer_payload JSONB`, `explanation`, `source_refs JSONB`, `canonical_hash`, `verification_status`, `difficulty` | unik `(version_id, canonical_hash)`; proyeksi publik membuang kunci & penjelasan sebelum submit |
| `node_items` | `node_id`, `item_id`, `sort_order` | `PK(node_id, item_id)`; pastikan satu versi sama; soal tantangan terpisah dari latihan |
| `class_publications` | `id`, `classroom_id`, `version_id`, `published_by`, `published_at`, `archived_at` | mengunci versi permanen; unik aktif `(classroom, version)` sesuai kebijakan |
| `learning_contexts` | `id`, `learner_id`, `version_id`, `publication_id nullable`, `mode`, `started_at`, `completed_at` | pribadi unik `(learner, version)` saat `publication_id IS NULL`; kelas unik `(learner, publication)`; CHECK pada `mode`; verifikasi `publication.version_id` cocok |
| `activity_sessions` | `id`, `context_id`, `node_id nullable`, `recovery_id nullable`, `state`, `created_at`, `submitted_at`, `answer_payload`, `score_num`, `score_den`, `request_key`, `legacy_exam_id nullable` | tepat satu `node_id` atau `recovery_id`; cek skor; pemilik lewat konteks; tautan ujian klasik unik |
| `activity_item_results` | `session_id`, `item_id`, `submitted_answer JSONB`, `score_fraction`, `submitted_at` | `PK(session_id, item_id)`; hasil permanen; pecahan `0–1` |
| `node_progress` | `context_id`, `node_id`, `first_completed_at`, `last_attempt_at`, `attempt_count` | `PK(context_id, node_id)`; penyelesaian dihitung server |
| `topic_evidence` | `context_id`, `topic_id`, `observed_count`, `correct_equiv`, `updated_at` | `PK(context_id, topic_id)`; cache yang dapat dibangun ulang dari `activity_item_results` |
| `recovery_missions` | `id`, `context_id`, `topic_id`, `item_id nullable`, `reason_code`, `state`, `cycle_no`, `created_at` | indeks `(context_id, state)`; item kelas wajib berasal dari cadangan tertinjau pada versi terbit |
| `learner_profiles` | `user_id`, `education_level nullable`, `grade nullable`, `leaderboard_visible`, `updated_at` | PK `user_id`; migrasi `0010`; peringkat menyala secara bawaan |
| `traffic_daily` | `local_day`, `page`, `source`, `device`, `views` | PK gabungan; hitungan harian WIB; migrasi `0011` |
| `traffic_visitors` | `local_day`, `visitor_hash`, `last_seen_at` | PK `(local_day, visitor_hash)`; sidik HMAC yang berganti tiap hari; dihapus sesudah 120 hari |
| `class_messages` | `id` (dibuat klien), `classroom_id`, `sender_id`, `body`, `created_at`, `deleted_at` | Isi maksimal 500 karakter; indeks `(classroom_id, created_at)`; isi pesan yang dihapus dikosongkan, kecuali pernah dilaporkan; migrasi `0012` |
| `class_message_reports` | `message_id`, `reporter_id`, `reason_code`, `resolved_at` | PK `(message_id, reporter_id)`; alasan `rude`, `unsafe`, atau `spam` |
| `classrooms.chat_enabled`, `class_memberships.chat_muted_at`, `class_memberships.chat_read_at` | Kolom tambahan | Buka atau tutup chat, bisukan murid, dan penanda pesan terakhir dibaca |
| `xp_ledger` | `id`, `user_id`, `context_id nullable`, `event_key`, `amount`, `local_day`, `created_at` | unik `(user_id, event_key)`; non-negatif, append-only |
| `learning_days` | `user_id`, `local_date`, `first_event_at` | `PK(user_id, local_date)` |
| `generation_jobs` | `id`, `actor_id`, `source_snapshot_id`, `adventure_id nullable`, `state`, `stage`, `attempts`, `lease_token`, `lease_until`, `next_run_at`, `request_key`, `input_hash`, `intermediate JSONB nullable`, `result_version_id nullable`, `error_code nullable`, `created_at`, `updated_at` | unik `(actor_id, request_key)`; indeks `(state, next_run_at)`; dibatasi pemilik |
| `issue_reports` | `id`, `reporter_id`, `version_id`, `item_id nullable`, `reason_code`, `note nullable`, `created_at` | batasi panjang teks, cek akses kelas/versi, bukan feed publik |
| `audit_events` | `id`, `actor_id nullable`, `action`, `target_type`, `target_id`, `class_id nullable`, `request_id`, `metadata_safe JSONB`, `created_at` | tanpa materi/kunci/secret; indeks target & waktu; append-only |

### Invarian Kepemilikan & Integritas

- Seluruh ID `node`, `topic`, dan `item` yang saling terkait harus berasal dari `adventure_version` yang sama; tegakkan dengan composite FK bila memungkinkan ditambah pengecekan transaksional dan tes integrasi.
- `learning_contexts.mode = 'personal'` jika dan hanya jika `publication_id IS NULL` dan pelajar adalah pemilik versi aktif; mode kelas mewajibkan keanggotaan aktif pada tiap baca/tulis, dengan publikasi mengunci versi. Anggota yang dicabut langsung ditolak di P0 sementara guru tetap menyimpan agregasi historis kelas.
- Publikasi guru hanya sah bila pengguna adalah pemilik kelas sekaligus pemilik petualangan, `reviewed_revision` sama dengan `revision_no` saat ini, nol item tidak valid, dan status `READY` atau versi `PUBLISHED` permanen yang sudah ditinjau pemilik. Pembekuan versi berjalan dalam transaksi yang sama. Hasil lama tidak pernah dipetakan ulang ke soal baru.
- Pemisahan soal dan kunci ditegakkan lewat proyeksi DTO di server; kolom JSON di DB bukan batas keamanan dengan sendirinya. Klien tidak punya akses DB langsung. Penjelasan mini-game hanya dikirim sesudah finalisasi sesi; kunci tantangan akhir mengikuti kebijakan ujian klasik.
- Idempotensi wajib untuk start, submit, publish, join, dan pemberian XP lewat kunci unik + row lock / conditional update. Retry dengan payload sama mengembalikan hasil tersimpan; payload berbeda pada kunci sama mengembalikan `409`. Finalisasi hanya boleh transisi `open -> finalized` sekali.

## Desain Indeks & Kueri

Indeks pada: `class_memberships(user_id, revoked_at)`, `class_publications(classroom_id, archived_at)`, `learning_contexts(learner_id, version_id)`, `learning_contexts(publication_id, completed_at)`, `activity_sessions(context_id, created_at)`, `activity_item_results(item_id, submitted_at)`, `generation_jobs(state, next_run_at)`, `xp_ledger(user_id, local_day)`, `audit_events(actor_id, created_at)`. Kueri progres guru dimulai dari daftar anggota aktif lalu `LEFT JOIN` ke konteks/progres; tampilkan denominator nyata (terdaftar, mulai, selesai, jawaban teramati); jangan menganggap baris kosong sebagai nilai nol. Hindari menyimpan persentase tanpa pembilang/penyebut. Gunakan paginasi untuk daftar siswa dan riwayat.

## Pendekatan Migrasi

1. Buat snapshot/backup DB serta jalankan tes baseline di staging atau branch Neon, bukan data produksi.
2. Tambah tabel baru, kolom adapter nullable, dan indeks lewat migrasi yang ditinjau. Pertahankan utuh tabel ujian, materi, akun, dan riwayat lama. Tanpa rename atau drop destruktif.
3. Tambah constraint sesudah backfill aman bila perlu. Uji migrasi di DB kosong sekaligus salinan berisi data sintetis.
4. Deploy dengan feature flag nonaktif, uji smoke klasik, aktifkan flag staging P0, lalu produksi hanya dengan izin Hammad. Saat rollback, matikan flag/revert kode dulu sambil mempertahankan tabel aditif; jangan pernah menghapus data pengguna demi rollback.

## Retensi & Penghapusan Data

Penghapusan materi/petualangan pribadi menghapus snapshot teks bila tidak ada referensi sah tersisa, menghapus data aktivitas/bukti pribadi sesuai kebijakan, dan menyamarkan/menjaga metadata hadiah minimal tanpa membocorkan sumber terhapus. Konten kelas terbit diarsipkan untuk mencegah akses baru dan mendukung permintaan redaksi/penghapusan. Data perantara job dibersihkan sesudah status terminal sesuai jadwal retensi (lihat dokumen 11).
