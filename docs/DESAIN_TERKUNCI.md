# Desain Terkunci EduHub

**Dikunci oleh Hammad pada 24 Desember 2026.** Redesign sudah selesai dan sudah terpasang di kode. Dokumen ini acuan tampilan untuk semua anggota tim dan AI agent. Diperbarui pada hari yang sama atas permintaan Hammad: rubah baru, animasi sorot, landing yang lebih lengkap, dan bahasa Inggris. Kalau isinya beda dengan dokumen lain, termasuk [05_DESIGN_SYSTEM.md](05_DESIGN_SYSTEM.md), ikuti dokumen ini.

## Pindah ke gaya buku kertas (30 Desember 2026)

Hammad menyetujui desain baru: landing buku pop-up dan aplikasi bergaya kertas. Semua halaman aplikasi sudah dipindah ke kode.

| Status | Layar |
|---|---|
| **Sudah gaya kertas** | Semua: landing, masuk, daftar, pilih kelas, beranda, pustaka, pilih bab, peta, latihan, misi beres, bikin petualangan, layar tunggu, pilih ujian, ujian, hasil ujian, peringkat, kelas, chat, profil, riwayat, pengaturan, studio guru, tinjau draf, superadmin, privasi, syarat, halaman galat |
| **Ada di desain, belum di aplikasi** | Misi harian dan "medali berikutnya" (backend-nya belum ada) |

- Komponennya di `components/kertas/`: `Cut` untuk guntingan, `Diorama` dan `Prop` untuk pulau, `PaperLayers` untuk latar, `PaperPage` untuk halaman tanpa menu. `Board`, `PageHead`, `Isle`, dan `PAGE` di `kit.tsx` dipakai semua isi halaman. Kelasnya `k-*` di `kertas.css`, yang diimpor dari `app/globals.css`. Jangan impor dari komponen, karena urutan lapisannya jadi salah di `npm run dev`.
- Warna kertas tiap menu di `components/eduhub/marks.ts`.
- Gambar layar di bawah masih gaya lama. Ikuti kodenya.
- `three` dikunci di 0.160.1 karena warna dan bayangan bukunya disetel di versi itu.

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
| Landing | [main](desain/main.webp), [HP](desain/main-hp.webp), [Inggris](desain/main-en.webp), [HP](desain/main-en-hp.webp) | `/`, `/en`, `/id` | `components/home/**` |
| Masuk dan daftar | [masuk](desain/masuk.webp), [HP](desain/masuk-hp.webp) | `/login`, `/register` | `components/auth/**` |
| Kebijakan privasi | [privasi](desain/privasi.webp), [HP](desain/privasi-hp.webp) | `/privacy` | `components/legal/**` |
| Syarat pakai | [syarat](desain/syarat.webp), [HP](desain/syarat-hp.webp) | `/terms` | `components/legal/**` |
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
| Pilih ujian | [klasik](desain/klasik.webp), [HP](desain/klasik-hp.webp) | `/exam/setup` | `app/(app)/exam/setup/page.tsx` |
| Mengerjakan ujian | [ujian](desain/ujian.webp), [HP](desain/ujian-hp.webp) | `/exam/start` | `app/exam/start/page.tsx`, `components/exam/**` |
| Hasil ujian | [hasil-ujian](desain/hasil-ujian.webp), [HP](desain/hasil-ujian-hp.webp) | `/exam/result` | `app/(app)/exam/result/page.tsx`, `components/exam/ReviewItem.tsx` |
| Memuat | [memuat](desain/memuat.webp), [HP](desain/memuat-hp.webp) | semua halaman di dalam kerangka | `components/eduhub/PanelLoading.tsx` |
| Studio guru | [studio](desain/studio.webp), [HP](desain/studio-hp.webp) | `/teacher`, `/teacher/classes/[id]`, `/teacher/adventures/[id]/review` | `components/eduhub/teacher/**` |
| Coba tanpa akun | [mulai](desain/coba-mulai.webp), [HP](desain/coba-mulai-hp.webp), [beranda](desain/coba-beranda.webp), [HP](desain/coba-beranda-hp.webp), [profil](desain/coba-profil.webp), [HP](desain/coba-profil-hp.webp), [butuh akun](desain/coba-kelas.webp), [HP](desain/coba-kelas-hp.webp), [simpan](desain/coba-tanya.webp), [HP](desain/coba-tanya-hp.webp) | `/learn/start` dan semua `/learn/**` tanpa login | `components/eduhub/guest.tsx`, `lib/guest/**` |
| Energi | [energi](desain/energi.webp), [HP](desain/energi-hp.webp), [habis](desain/energi-habis.webp), [HP](desain/energi-habis-hp.webp) | pil di beranda, `/learn/new` | `components/eduhub/Energy.tsx`, `lib/energy.ts` |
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
| Rubah | `Fox` dengan 13 gerak: idle, thinking, celebrate, encourage, resting, walk, read, jump, explore, teach, dance, look, dan write. `FoxShow` berganti gerak sendiri. Pilih gerak yang cocok dengan isi layar |
| Animasi sorot | Kelas `eh-up`, `eh-slide`, `eh-wiggle`, `eh-chip`, dan `eh-link` di `app/globals.css`. Tiap tombol, tautan, dan kartu yang bisa diklik wajib punya salah satunya. Hanya jalan di perangkat dengan kursor |
| Muncul saat digulir | `Reveal` dan `data-scene`. Jangan bikin pengamat scroll baru |
| Ilustrasi | Rubah, pulau, avatar, dan medali asli di `public/eduhub/`. Tidak menjiplak aset Duolingo |
| Gerak | Berhenti total saat sistem meminta gerak dikurangi atau setelan Kurangi animasi menyala |
| Superadmin | Satu layar tanpa gulir di laptop: menu samping, enam angka utama, tiga grafik, empat daftar. Kartunya yang bergulir, bukan halamannya. Angka selalu dibanding rentang sebelumnya; hari sebelum pencatatan ditulis "Belum dicatat", bukan nol |
| Studio guru dan superadmin | Tenang, tanpa XP, medali, atau maskot yang bergerak ramai |
| Bahasa Indonesia | Santai dan pendek, pakai "kamu". Tanpa istilah teknis dan tanpa klaim yang belum terbukti |
| Bahasa Inggris | Wajib ada untuk semua teks. Caranya di bagian *Dua bahasa* |

## Yang diam dan yang digulir

Halaman murid ada di `app/(app)/**` dan memakai satu kerangka, `app/(app)/layout.tsx`. Jangan memasang `AppShell` lagi di halaman, karena menunya jadi dibongkar pasang tiap pindah.

| Bagian | Perilaku |
|---|---|
| Menu samping, header HP, tab bawah, header studio guru, menu samping superadmin | Diam |
| Panel utama | Satu-satunya yang digulir |
| Tab Profil dan deretan mapel | Menempel di atas panel, lewat `PinnedBar` atau `sticky top-[var(--appbar,0px)] md:top-0` |
| Peta: kartu judul (tablet dan laptop) dan kolom ringkasan (laptop) | Menempel di atas |
| Latihan, ujian, bikin petualangan, pilih kelas | Bilah atas dan tombol bawah diam. Pilih kelas cuma tombol bawahnya |

Aturan memuat:

1. Yang diganti cuma panel utama, lewat `loading.tsx` yang memakai `PanelLoading`. Jangan membuat `app/loading.tsx`, karena itu menutup satu layar penuh.
2. Bentuknya mengikuti halaman yang dituju. Halaman baru ditambahkan ke daftar `PANELS`, dan `<Loaded>` di dalamnya memakai kerangka yang sama lewat `skeleton`.
3. Rubah hanya untuk tunggu yang memang lama: menyusun petualangan, membuat soal, dan menilai ujian.
4. Halaman yang dibuka lagi dalam 30 detik langsung tampil. Setelah mengubah profil dari klien, panggil `router.refresh()`.

## Tampilan HP

Di bawah 768 px, aplikasinya memakai susunan aplikasi ponsel. Bilahnya ada di `components/eduhub/MobileBars.tsx`, ukurannya di `app/globals.css` (`--appbar`, `--tabs`, `--bars`).

| Bagian | Aturan |
|---|---|
| Bilah atas | Layar utama: judul layar. Layar turunan: tombol kembali dan judul. Beranda: logo. Judul baru didaftarkan di `screenFor` (`AppShell.tsx`) atau `StudioAppBar` |
| `<h1>` halaman | Tetap ada, tapi `max-md:sr-only` kalau isinya sama dengan bilah atas |
| Tab bawah | Lima paling banyak. Murid dan guru punya tabnya sendiri. Chat, atur ujian, dan hasil ujian tanpa tab |
| Tombol utama | Yang jauh di bawah ditempel lewat `StickyAction`. Tombol tambah memakai `eh-fab` |
| Dialog | Pakai `Sheet` atau `ConfirmDialog`: di HP naik dari bawah, di layar lebar di tengah |
| Pilihan sebaris | `Segmented` otomatis selebar layar |
| Tabel | Di HP jadi kartu, bukan digeser ke samping |

## Dua bahasa

Aplikasi jalan dalam bahasa Indonesia dan Inggris. Aturannya:

1. Tulis teks Indonesia di kode lewat `t("...")`: `useT()` di komponen klien, `await getT()` di komponen server. Teks di luar komponen dibungkus `msg("...")`.
2. Tambahkan terjemahannya di `lib/i18n/en.ts`. Kuncinya teks Indonesia yang sama persis. `tests/i18n.test.ts` gagal kalau ada yang kelewat.
3. Isian memakai `{nama}`. Bentuk jamak Inggris ditulis `{n|stop|stops}`.
4. Pesan galat API ditulis dalam bahasa Indonesia dan diterjemahkan di klien, jadi pesannya juga harus ada di `en.ts`.
5. Isi pelajaran tidak diterjemahkan. Petualangan baru disusun dalam bahasa yang sedang dipakai, sedangkan soal Latihan ujian tetap berbahasa Indonesia.

Bahasa dipilih dari kue `LanguageSwitch`, lalu bahasa peramban. `/en` dan `/id` menyetel bahasanya langsung.

## Beda yang disengaja

Di bagian ini aplikasi yang benar, bukan gambarnya.

| Di gambar | Di aplikasi | Alasan |
|---|---|---|
| Tombol pindah Murid dan Guru di chat | Guru melihat tombol Tutup chat | Di gambar cuma buat menunjukkan dua sudut pandang |

Layar yang belum punya gambar: beranda studio guru, tinjau draf, menyusun petualangan yang gagal, dan halaman galat. Untuk layar itu, tampilan di aplikasi yang jadi acuan.
