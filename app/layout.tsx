import type { Metadata, Viewport } from "next";
import { Baloo_2, Inter, Nunito, Plus_Jakarta_Sans } from "next/font/google";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { TrafficBeacon } from "@/components/eduhub/TrafficBeacon";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { getLocale, getT } from "@/lib/i18n/server";
import { shareImage, SITE_URL } from "@/lib/site";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const baloo = Baloo_2({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-baloo",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-nunito",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const image = shareImage(locale);
  return {
  metadataBase: new URL(SITE_URL),
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "EduHub", statusBarStyle: "default" },
  openGraph: { type: "website", siteName: "EduHub", locale: locale === "en" ? "en_US" : "id_ID", images: [image] },
  twitter: { card: "summary_large_image", images: [image] },
  title: t("EduHub: petualangan belajar untuk SD, SMP, dan SMA"),
  description: t(
    "Pelajaran singkat, latihan dengan penjelasan, dan ujian untuk siswa SD, SMP, dan SMA. Bisa dari catatanmu sendiri."
  ),
  keywords: [
    "EduHub",
    "latihan ujian",
    "belajar interaktif",
    "latihan soal",
    "SD",
    "SMP",
    "SMA",
  ],
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Papan ketik Android ikut mengecilkan layar, jadi kolom chat dan tombol bawah tidak tertutup.
  interactiveWidget: "resizes-content",
  themeColor: "#3A1794",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${plusJakartaSans.variable} ${inter.variable} ${baloo.variable} ${nunito.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-white antialiased">
        <TrafficBeacon />
        <LocaleProvider locale={locale}>
          <ErrorBoundary>
            <SessionProvider>
              {children}
            </SessionProvider>
          </ErrorBoundary>
        </LocaleProvider>
      </body>
    </html>
  );
}
