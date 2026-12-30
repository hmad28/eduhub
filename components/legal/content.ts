// components/legal/content.ts
// Isi kebijakan privasi dan syarat pakai. Kalau data yang disimpan berubah, halaman ini ikut diubah.
import { msg } from "@/lib/i18n/translate";
import type { Papers } from "@/components/kertas/parts";
import type { SpriteName } from "@/components/kertas/sprites";

export interface LegalDocument {
  title: string;
  lead: string;
  art: SpriteName;
  papers: Papers;
  phase: number;
  other: { href: string; label: string };
  sections: { id: string; title: string; text?: string[]; points?: string[] }[];
}

export const PRIVACY: LegalDocument = {
  title: msg("Kebijakan privasi"),
  lead: msg("Data apa yang EduHub simpan, dipakai buat apa, siapa yang bisa lihat, dan cara menghapusnya."),
  art: "peti",
  papers: ["#0FA3B1", "#14C4B4", "#2BE0BE"],
  phase: 2.9,
  other: { href: "/terms", label: msg("Syarat pakai") },
  sections: [
    {
      id: "data",
      title: msg("Data yang disimpan"),
      points: [
        msg("Akun: nama, email, foto profil, dan kata sandi yang sudah diacak. Kata sandi aslinya nggak pernah disimpan."),
        msg("Login Google: nama, email, foto profil, dan kode akses login dari Google. EduHub nggak meminta akses ke Gmail, Drive, atau kontakmu."),
        msg("Coba tanpa akun: kelas yang kamu pilih, jawaban, nilai, dan XP disimpan sementara tanpa nama atau email. Isinya pindah ke akunmu kalau kamu masuk dan memilih menyimpannya."),
        msg("Belajar: tingkat kelas, jawaban, nilai, XP, dan riwayat ujian."),
        msg("Materi: file yang kamu unggah dan teks di dalamnya."),
        msg("Kelas: kelas yang kamu ikuti, pesan di chat kelas, dan laporan yang kamu kirim."),
        msg("Alamat IP: dipakai buat membatasi percobaan login dan permintaan yang terlalu banyak. Catatannya dibersihkan berkala."),
      ],
    },
    {
      id: "guna",
      title: msg("Dipakai buat apa"),
      text: [
        msg("Buat menjalankan akunmu, menyusun pelajaran, menyimpan progres, dan menjaga EduHub tetap aman. Data dari Google cuma dipakai buat login dan mengisi profil."),
        msg("EduHub nggak menjual datamu, nggak memasang iklan, dan nggak memakai data login Google untuk melatih AI."),
      ],
    },
    {
      id: "ai",
      title: msg("Materi yang diproses AI"),
      text: [
        msg("Waktu kamu bikin petualangan atau soal ujian, topik atau teks materimu dan jenjang kelasnya dikirim ke Google Gemini. Nama dan emailmu nggak ikut dikirim, kecuali kamu menulisnya di dalam materi."),
        msg("Tergantung paket yang dipakai, Google bisa menyimpan isinya dan memakainya untuk memperbaiki layanan, termasuk lewat peninjau manusia. Jadi, jangan masukkan data pribadi atau dokumen rahasia."),
      ],
    },
    {
      id: "lihat",
      title: msg("Siapa yang bisa lihat"),
      points: [
        msg("Gurumu melihat namamu dan progres tugas di kelasnya. Guru nggak melihat riwayat ujian atau materi pribadimu."),
        msg("Pesan di chat kelas dilihat guru dan semua anggota kelas. Pesan yang dilaporkan bisa dilihat pengelola EduHub."),
        msg("Papan peringkat menampilkan nama panggilan, gambar profil, tingkat kelas, dan XP ke pengguna lain yang login. Bisa kamu matikan di pengaturan."),
        msg("Materimu nggak ditampilkan ke pengguna lain. Tapi file aslinya disimpan di alamat acak yang bisa dibuka siapa pun yang punya alamat itu, jadi jangan unggah dokumen rahasia."),
      ],
    },
    {
      id: "layanan",
      title: msg("Layanan yang membantu EduHub"),
      text: [msg("EduHub memakai Google untuk login dan AI, Neon untuk database, UploadThing untuk menyimpan file, dan penyedia hosting untuk menjalankan situs. Server mereka bisa berada di luar Indonesia.")],
    },
    {
      id: "kue",
      title: msg("Kue dan penghitung kunjungan"),
      text: [
        msg("Kue cuma dipakai untuk login, mengingat bahasa pilihanmu, dan mengenali sesi coba tanpa akun selama 7 hari. Nggak ada kue iklan."),
        msg("EduHub menghitung kunjungan halaman tanpa kue. Tanda pengunjungnya diacak ulang tiap hari, jadi nggak bisa dipakai mengikuti kamu dari hari ke hari."),
      ],
    },
    {
      id: "anak",
      title: msg("Buat pengguna di bawah 18 tahun"),
      text: [msg("Minta izin orang tua atau wali dulu sebelum bikin akun. Orang tua atau wali boleh minta melihat, memperbaiki, atau menghapus data anaknya lewat email di bawah.")],
    },
    {
      id: "hapus",
      title: msg("Melihat, memperbaiki, dan menghapus data"),
      text: [
        msg("Materi bisa kamu hapus sendiri di Pustaka. Untuk menghapus akun beserta datanya, atau minta salinan data, kirim email dari alamat yang kamu pakai di EduHub."),
        msg("Data disimpan selama akunmu masih ada, kecuali kamu menghapusnya lebih dulu."),
        msg("Progres coba tanpa akun bisa kamu hapus sendiri di Profil. Kalau dibiarkan, isinya nggak bisa dibuka lagi setelah 7 hari, lalu dihapus berkala."),
      ],
    },
    {
      id: "ubah",
      title: msg("Kalau kebijakan ini berubah"),
      text: [msg("Tanggal di atas ikut diperbarui. Kalau perubahannya besar, pemberitahuannya muncul di EduHub.")],
    },
  ],
};

export const TERMS: LegalDocument = {
  title: msg("Syarat pakai"),
  lead: msg("Aturan main EduHub, ditulis singkat biar gampang dibaca."),
  art: "r_ajar",
  papers: ["#FF9A2E", "#FFB84A", "#FFD874"],
  phase: 1.5,
  other: { href: "/privacy", label: msg("Kebijakan privasi") },
  sections: [
    {
      id: "akun",
      title: msg("Akunmu"),
      points: [
        msg("Pakai email milikmu sendiri dan jaga kata sandinya."),
        msg("Kalau umurmu di bawah 18 tahun, minta izin orang tua atau wali dulu."),
        msg("Akses guru diberikan oleh pengelola EduHub, bukan dipilih sendiri."),
      ],
    },
    {
      id: "materi",
      title: msg("Materi yang kamu unggah"),
      text: [
        msg("Materimu tetap milikmu. Kamu mengizinkan EduHub menyimpan dan memprosesnya, termasuk lewat AI, buat menyusun pelajaran dan soal."),
        msg("Unggah cuma materi yang boleh kamu pakai. Jangan unggah data pribadi orang lain atau dokumen rahasia."),
      ],
    },
    {
      id: "ai",
      title: msg("Isi buatan AI"),
      text: [msg("Pelajaran dan soal ditulis AI dan masih bisa salah. Pakai buat latihan, dan cek lagi ke buku atau gurumu. Kalau nemu yang keliru, laporkan dari halaman soalnya. Nilai di EduHub bukan nilai rapor.")],
    },
    {
      id: "larangan",
      title: msg("Yang nggak boleh"),
      points: [
        msg("Mengejek, mengancam, atau menyebar data pribadi orang lain di chat kelas."),
        msg("Mengunggah isi yang melanggar hukum atau hak cipta."),
        msg("Mencoba masuk ke akun orang lain, mengambil kunci jawaban, atau mengganggu layanan."),
      ],
    },
    {
      id: "tindakan",
      title: msg("Kalau aturan dilanggar"),
      text: [msg("Guru bisa menghapus pesan, membisukan, atau mengeluarkan murid dari kelasnya. Pengelola EduHub bisa membatasi atau menutup akun yang melanggar.")],
    },
    {
      id: "layanan",
      title: msg("Soal layanannya"),
      text: [msg("EduHub masih dikembangkan. Fiturnya bisa berubah, dan situsnya kadang nggak bisa dibuka. Simpan salinan materi pentingmu sendiri.")],
    },
    {
      id: "ubah",
      title: msg("Kalau syarat ini berubah"),
      text: [msg("Tanggal di atas ikut diperbarui. Kalau perubahannya besar, pemberitahuannya muncul di EduHub.")],
    },
  ],
};
