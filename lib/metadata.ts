// lib/metadata.ts
import { Metadata } from "next";
import { SITE_URL } from "./site";

const siteConfig = {
  name: "EduHub",
  description:
    "Platform belajar interaktif bertahap untuk siswa SD, SMP, dan SMA di berbagai mata pelajaran, lengkap dengan mode latihan UjianKu klasik.",
  url: SITE_URL,
  ogImage: `${SITE_URL}/og.png`,
  creator: "EduHub Team",
  keywords: [
    "EduHub",
    "UjianKu",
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

export function constructMetadata({
  title = siteConfig.name,
  description = siteConfig.description,
  image = siteConfig.ogImage,
  noIndex = false,
  path = "/",
}: {
  title?: string;
  description?: string;
  image?: string;
  noIndex?: boolean;
  /** Alamat halaman ini, misalnya "/privacy". */
  path?: string;
} = {}): Metadata {
  return {
    title: title === siteConfig.name ? title : `${title} | ${siteConfig.name}`,
    description,
    keywords: siteConfig.keywords,
    authors: [{ name: siteConfig.creator }],
    creator: siteConfig.creator,
    openGraph: {
      type: "website",
      locale: "id_ID",
      url: `${siteConfig.url}${path}`,
      title,
      description,
      siteName: siteConfig.name,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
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
