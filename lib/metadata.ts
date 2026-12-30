// lib/metadata.ts
import { Metadata } from "next";
import { getLocale } from "./i18n/server";
import { shareImage, SITE_URL } from "./site";

const siteConfig = {
  name: "EduHub",
  description:
    "Platform belajar interaktif bertahap untuk siswa SD, SMP, dan SMA di berbagai mata pelajaran, lengkap dengan latihan ujian.",
  url: SITE_URL,
  creator: "EduHub Team",
  keywords: [
    "EduHub",
    "latihan ujian",
    "belajar interaktif",
    "ujian online",
    "pendidikan",
    "SD",
    "SMP",
    "SMA",
    "latihan soal",
    "pembahasan soal",
  ],
};

export async function constructMetadata({
  title = siteConfig.name,
  description = siteConfig.description,
  noIndex = false,
  path = "/",
}: {
  title?: string;
  description?: string;
  noIndex?: boolean;
  /** Alamat halaman ini, misalnya "/privacy". */
  path?: string;
} = {}): Promise<Metadata> {
  const locale = await getLocale();
  const image = shareImage(locale);
  return {
    title: title === siteConfig.name ? title : `${title} | ${siteConfig.name}`,
    description,
    keywords: siteConfig.keywords,
    authors: [{ name: siteConfig.creator }],
    creator: siteConfig.creator,
    openGraph: {
      type: "website",
      locale: locale === "en" ? "en_US" : "id_ID",
      url: `${siteConfig.url}${path}`,
      title,
      description,
      siteName: siteConfig.name,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: {
      index: !noIndex,
      follow: !noIndex,
      googleBot: {
        index: !noIndex,
        follow: !noIndex,
      },
    },
  };
}

export { siteConfig };
