# Desain Terkunci EduHub

**Dikunci oleh Hammad pada 24 Desember 2026.** Redesign sudah selesai dan sudah terpasang di kode. Dokumen ini acuan tampilan untuk semua anggota tim dan AI agent. Kalau isinya beda dengan dokumen lain, termasuk [05_DESIGN_SYSTEM.md](05_DESIGN_SYSTEM.md), ikuti dokumen ini.

## Aturan

1. **Jangan mendesain ulang.** Tata letak, warna, font, bentuk tombol, ikon, maskot, pulau, logo, animasi, dan gaya bahasa sudah final.
2. **Boleh tanpa izin:** memperbaiki bug, teks kepotong, layar yang pecah, kontras, fokus keyboard, dan pembaca layar, selama tampilannya tetap sama.
3. **Wajib izin Hammad dulu:** mengubah tampilan, menambah halaman atau komponen dengan gaya baru, mengganti aset, dan menambah library UI atau animasi.
4. **Layar baru** disusun dari komponen yang sudah ada. Kalau belum cukup, tulis kebutuhannya ke Hammad.
5. Kalau gambar dan aplikasi beda, cek dulu tabel *Beda yang disengaja* di bawah. Kalau tidak tercantum, laporkan sebagai temuan.

## Acuan

- **Kode yang sudah terpasang.** Kelas `eh-*` di `app/globals.css` dan komponen bersama di `components/eduhub/ui.tsx`.
- **Gambar layar** di [docs/desain](desain). Data di dalam gambar cuma contoh.
- File asli Claude Design dipegang Hammad.

| Layar | Gambar (laptop, HP) | Alamat | Kode utama |
|---|---|---|---|
| Landing | [main](desain/main.webp), [HP](desain/main-hp.webp) | `/` | `components/home/LandingPage.tsx`, `LandingQuiz.tsx`, `ScrollMotion.tsx` |
| Masuk dan daftar | [masuk](desain/masuk.webp), [HP](desain/masuk-hp.webp) | `/login`, `/register` | `components/auth/**` |
| Pilih kelas | [pilih-kelas](desain/pilih-kelas.webp), [HP](desain/pilih-kelas-hp.webp) | `/learn/start` | `GradePicker.tsx` |
| Pilih mapel | [mapel](desain/mapel.webp), [HP](desain/mapel-hp.webp) | `/learn` | `LearnHomeClient.tsx` |
| Pilih bab | [bab](desain/bab.webp), [HP](desain/bab-hp.webp) | `/learn/subjects/[subject]` | `SubjectClient.tsx` |
| Peta belajar | [belajar](desain/belajar.webp), [HP](desain/belajar-hp.webp) | `/learn/adventures/[id]` | `JourneyMapClient.tsx` |
| Latihan dan pos selesai | [latihan](desain/latihan.webp), [HP](desain/latihan-hp.webp), [selesai](desain/selesai.webp), [HP](desain/selesai-hp.webp) | `/learn/adventures/[id]/play/[nodeId]` | `ActivityPlayer.tsx` |
| Pustaka | [pustaka](desain/pustaka.webp), [HP](desain/pustaka-hp.webp) | `/learn/library` | `LibraryClient.tsx` |
| Bikin petualangan | [buat](desain/buat.webp), [HP](desain/buat-hp.webp) | `/learn/new`, `/learn/generations/[id]` | `CreateAdventureClient.tsx`, `GenerationClient.tsx` |
| Peringkat | [peringkat](desain/peringkat.webp), [HP](desain/peringkat-hp.webp) | `/learn/leaderboard` | `LeaderboardClient.tsx` |
| Kelas murid | [kelas](desain/kelas.webp), [HP](desain/kelas-hp.webp) | `/learn/classes` | `ClassesClient.tsx` |
| Chat kelas | [chat](desain/chat.webp), [HP](desain/chat-hp.webp) | `/learn/classes/[id]/chat`, `/teacher/classes/[id]/chat` | `ClassChat.tsx` |
| Profil | [profil](desain/profil.webp), [HP](desain/profil-hp.webp) | `/settings` | `SettingsClient.tsx` |
| Riwayat ujian | [riwayat](desain/riwayat.webp), [HP](desain/riwayat-hp.webp) | `/settings?tab=ujian` | `ExamHistory.tsx` |
| Pengaturan | [pengaturan](desain/pengaturan.webp), [HP](desain/pengaturan-hp.webp) | `/settings?tab=pengaturan` | `SettingsClient.tsx` |
| Atur ujian klasik | [klasik](desain/klasik.webp), [HP](desain/klasik-hp.webp) | `/exam/setup` | `app/exam/setup/page.tsx` |
| Studio guru | [studio](desain/studio.webp), [HP](desain/studio-hp.webp) | `/teacher`, `/teacher/classes/[id]`, `/teacher/adventures/[id]/review` | `components/eduhub/teacher/**` |
| Superadmin | [admin](desain/admin.webp), [HP](desain/admin-hp.webp) | `/admin` | `components/eduhub/admin/AdminDashboard.tsx` |
| Logo | [logo](desain/logo.webp) | Semua halaman | `components/eduhub/Logo.tsx` |

Nama file tanpa folder di kolom terakhir ada di `components/eduhub/`.

## Gaya yang dikunci

| Bagian | Nilai |
|---|---|
| Font | Baloo 2 untuk judul (`eh-title`), Nunito untuk isi. Isi 17px, teks kecil minimal 16px, kecuali label pendek seperti jam pesan |
| Warna utama | Ungu `#6346D9`, ungu tua `#4830A9`, tinta `#24243A`, teks lembut `#4A4C66`, garis `#DADBEA` |
| Warna pendukung | Emas `#F8B83E`, langit `#C4E7FF`, hijau `#167A4B` dan `#3CCB82`, merah `#B52E47` |
| Tombol | Garis tinta 2,5px, sudut 17px, bayangan padat 5px di bawah, turun saat ditekan. Pakai `eh-btn` |
| Ikon | `lucide-react`. Tanpa emoji |
| Ilustrasi | Rubah, pulau, avatar, dan medali asli di `public/eduhub/`. Tidak menjiplak aset Duolingo |
| Gerak | Berhenti total saat sistem meminta gerak dikurangi atau setelan Kurangi animasi menyala |
| Studio guru dan superadmin | Tenang, tanpa XP, medali, atau maskot yang bergerak ramai |
| Bahasa | Indonesia santai dan pendek, pakai "kamu". Tanpa istilah teknis dan tanpa klaim yang belum terbukti |

## Beda yang disengaja

Di bagian ini aplikasi yang benar, bukan gambarnya.

| Di gambar | Di aplikasi | Alasan |
|---|---|---|
| Pilihan "Aku guru" saat masuk | Tidak ada | Akses guru diberikan di server, bukan dipilih sendiri |
| Tanggal kumpul tugas | Tidak ada | Database belum punya tenggat tugas |
| Sakelar pengingat belajar | Tidak ada | Fiturnya belum dibuat |
| Tombol pindah Murid dan Guru di chat | Guru melihat tombol Tutup chat | Di gambar cuma buat menunjukkan dua sudut pandang |
