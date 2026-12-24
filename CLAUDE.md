# CLAUDE.md — Pintu Masuk AI Agent EduHub

Ikuti [AGENTS.md](AGENTS.md) sebagai satu-satunya sumber aturan utama untuk semua pekerjaan di repositori ini.

> **Kondisi terbaru (24 Desember 2026):** redesign sudah selesai dan dikunci Hammad di [docs/DESAIN_TERKUNCI.md](docs/DESAIN_TERKUNCI.md). `Z3`–`Z5` dan `D3`–`D5` sudah ikut dikerjakan, jadi jangan dibangun ulang. Tugas aktif sekarang `H3`, `Z6`, dan `D6`. Baca bagian *Kondisi Terbaru* di [AGENTS.md](AGENTS.md) dulu.

## Urutan Wajib Pertama (Sebelum Edit Apa Pun)

1. **Tanyakan siapa yang sedang bekerja saat ini** dan tunggu konfirmasinya:
   - **Hammad** (Leader — Arsitektur, Skema DB, Auth/Keamanan, Review & ACC Tugas)
   - **Ziyad** (Fitur — Backend, Pipeline AI, Penilaian, Mesin Adaptif, Pengujian)
   - **Dzaki** (UI/UX — Design System, SVG Original, Halaman Frontend, Motion, Aksesibilitas)
2. **Buka [docs/TASK_BOARD.md](docs/TASK_BOARD.md) dan cek gerbang ACC Hammad:**
   - Kerjakan **hanya 1 tugas** yang berstatus `🟡 SIAP DIKERJAKAN` atau `🔴 REVISI` untuk anggota tersebut.
   - **Dilarang mengerjakan tugas `🔒 TERKUNCI`** dan **dilarang lanjut ke tugas berikutnya** sebelum Hammad memberi status `✅ DISETUJUI HAMMAD`.
   - Setelah 1 tugas selesai, keluarkan laporan memakai template di `docs/TASK_BOARD.md` lalu berhenti untuk dicek Hammad.
3. **Kunci pengeditan file secara ketat** hanya pada area milik anggota tersebut sesuai [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md). Dilarang mengedit file milik rekan tim lain; tulis *Permintaan Serah Terima Antarmuka* sebagai gantinya.
4. **Terapkan 8 repositori skill, anti-slop & audit keamanan wajib** yang tercantum di [AGENTS.md](AGENTS.md) dan [docs/TEAM_WORKFLOW.md](docs/TEAM_WORKFLOW.md).
