// lib/site.ts
// Alamat resmi dan kontak EduHub. Dipakai metadata, sitemap, robots, dan halaman kebijakan.
export const SITE_URL = "https://eduhub.hammad.studio";

/** Gambar yang muncul waktu link EduHub dibagikan. Nama filenya diganti kalau gambarnya berubah, karena WhatsApp menyimpan yang lama. */
export const shareImage = (locale: "id" | "en") => ({
  url: `${SITE_URL}/og-${locale}.jpg`,
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: locale === "en" ? "Open the book, step into its world. A pop-up book with a school, trees, and the EduHub fox." : "Buka bukunya, masuk ke dunianya. Buku pop-up berisi sekolah, pohon, dan rubah EduHub.",
});

export const CONTACT_EMAIL = "hello@hammad.studio";
