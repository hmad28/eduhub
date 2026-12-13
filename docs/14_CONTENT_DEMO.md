# 14 — Konten Demo Original & Desain Fixture

Gunakan materi pendidikan sintetis dan akun fiktif. Fixture ini disusun khusus untuk demo; ini bukan data siswa nyata maupun hasil panggilan AI live. Layar tinjauan guru boleh menampilkannya sebagai sudah ditinjau oleh guru demo setelah proses seed eksplisit. Generate live dapat memakai sumber yang sama dengan variasi output alami.

## Materi Sumber: Dasar Jaringan Komputer — Cyber City

Salin segmen berikut ke dokumen teks atau PDF yang didukung untuk demo. Pertahankan ID segmen (`S1`–`S4`) sebagai pelacakan referensi sumber (*provenance*):

- **S1:** Alamat IP (*IP address*) mengidentifikasi antarmuka jaringan untuk komunikasi di jaringan IP. IPv4 menggunakan 32 bit yang sering ditulis sebagai empat oktet desimal. Alamat IP dan *subnet mask* membantu perangkat menentukan apakah tujuan berada di jaringan lokalnya.
- **S2:** DNS (*Domain Name System*) menerjemahkan nama domain menjadi catatan seperti alamat IP. Pengguna cukup mengetik nama domain tanpa harus menghafal alamat IP. DNS tidak bertugas mengalokasikan alamat IP klien secara otomatis.
- **S3:** DHCP (*Dynamic Host Configuration Protocol*) menyediakan konfigurasi jaringan secara otomatis ke klien, seperti alamat IP, *subnet mask*, *default gateway*, dan server DNS. Masa sewa (*lease*) DHCP dapat habis dan diperbarui.
- **S4:** *Default gateway* adalah lompatan berikutnya (*next hop*) yang digunakan saat tujuan berada di luar jaringan lokal dan tidak ada rute lebih spesifik. Router meneruskan paket antarjaringan berdasarkan informasi routing.

## Struktur Dunia Demo

| Topik | Pelajaran | Latihan | Cadangan Pemulihan (*Reserve*) |
|---|---|---|---|
| **IP Station** | S1, alamat IP vs subnet | PG / Benar-Salah | Skenario IP baru |
| **DNS Tower** | S2, resolusi nama domain | PG / Menjodohkan | Skenario gagal buka nama domain |
| **DHCP Dock** | S3, konfigurasi otomatis | PG / Benar-Salah | Skenario laptop baru terhubung |
| **Gateway Gate** | S4, tujuan lokal vs luar | PG / Menjodohkan | Skenario *next hop* luar jaringan |
| **Cyber Challenge** | Campuran 4 topik | 6–8 item terverifikasi terpisah | Tidak mengulang kunci latihan |

Urutan `IP → DNS → DHCP → Gateway` adalah jalur yang disarankan, bukan kunci prasyarat kaku. Semua topik memiliki referensi sumber (`S1`–`S4`). Gunakan hash konten berbeda untuk soal cadangan. Pakai copy UI jujur: *"Bukti awal"* untuk 1–2 jawaban, bukan langsung persentase penguasaan tinggi.

## Contoh Item Soal (Ditinjau Penulis; Tetap Wajib Diuji Agent)

| Topik | Tipe & Pertanyaan | Kunci | Umpan Balik / Penjelasan |
|---|---|---|---|
| IP | PG: Berapa bit alamat IPv4? `16` / `32` / `64` / `128` | `32` | IPv4 menggunakan 32 bit yang ditulis dalam empat oktet desimal. |
| DNS | PG: Layanan apa yang membantu menerjemahkan nama domain menjadi alamat IP? `DNS` / `DHCP` / `gateway` / `HTML` | `DNS` | DNS menyediakan catatan (*record*) nama domain, termasuk alamat IP. |
| DHCP | Benar/Salah: DHCP dapat memberikan konfigurasi IP secara otomatis. | `Benar` | DHCP dapat memberi IP, subnet mask, gateway, dan server DNS otomatis. |
| Gateway | Benar/Salah: Default gateway digunakan untuk mengirim paket ke tujuan di luar jaringan lokal jika tidak ada rute yang lebih spesifik. | `Benar` | Gateway berperan sebagai *next hop* dalam kondisi tersebut. |
| Campuran | Menjodohkan: `DNS`, `DHCP`, `Router` → `Resolusi nama`, `Konfigurasi otomatis`, `Meneruskan paket antarjaringan` | Pasangan tepat | Masing-masing memiliki peran berbeda di jaringan. |
| Cadangan DNS | PG: Laptop bisa mengakses server lewat IP, tetapi gagal lewat nama domain. Layanan mana yang paling relevan diperiksa terlebih dahulu? `DNS` / `printer` / `DHCP lease saja` / `monitor` | `DNS` | Gejala ini mengarah pada gangguan resolusi nama; bukan satu-satunya penyebab pasti, tetapi langkah cek paling relevan pertama. |
| Cadangan DHCP | PG: Laptop baru memerlukan IP dan gateway secara otomatis. Layanan mana yang sesuai? `DHCP` / `DNS` / `FTP` / `HTTP` | `DHCP` | DHCP menyediakan konfigurasi jaringan secara otomatis ke klien. |

Jangan mengulang soal identik antara latihan dan Tantangan Akhir. Pastikan posisi opsi benar seimbang (tidak bias di satu huruf) dan melewati verifikasi kunci. Jangan menyertakan perintah jaringan berbahaya atau alamat target nyata.

## Akun & Data Demo Sintetis

- **Guru Rina** (fiktif), kelas **“XII TKJ — Demo”**. **Siswa Nara**, **Siswa Bima**, serta **Akun Luar (Outsider)** untuk uji isolasi keamanan. Dilarang menaruh email atau password asli di repositori; lakukan seed melalui variabel env lokal. Kode gabung kelas demo dihasilkan saat runtime, jangan pernah memakai kode produksi statis.
- **Skenario Nara di topik DNS:** untuk mendemonstrasikan ambang adaptasi, seed dua item DNS *unik* sebelumnya (1 benar, 1 salah); jawaban salah ke-3 menghasilkan `1/3 = 33,3%` → status *"Disarankan tinjau ulang"*. Jelaskan jujur saat demo bahwa dua observasi awal adalah data seed. Setelah menjawab benar 1 soal cadangan baru, skor observasi naik ke `2/4 = 50%` (masih perlu tinjau ulang — UI jujur tidak langsung mengklaim lulus sempurna). Alternatif tanpa seed: tampilkan tawaran pemulihan opsional segera sesudah kesalahan pertama.
- **Skenario Bima:** terdaftar di kelas namun belum memulai; denominator kelas tampil `2 siswa terdaftar, 1 mulai, 0 selesai` hingga demo selesai. Belum mencoba ditampilkan sebagai *Belum dinilai*, bukan nilai `0`. Guru Rina tidak dapat melihat petualangan pribadi milik Nara.

## Aset Visual & Audio Original

Buat ilustrasi hero SVG statis, 5 ekspresi maskot **Pip**, latar dunia **Cyber City**, ikon, dan efek selebrasi selesai secara original. Catat sumber/penulis dan lisensi setiap aset pihak ketiga (jika ada). Audio bersifat opsional dan mati secara default; gunakan efek suara pendek original atau berlisensi bebas. Dilarang memakai aset Duolingo atau karakter berhak cipta. Jangan memajang tangkapan layar palsu sebelum implementasi nyata selesai; beri label jelas bila berupa mockup.
