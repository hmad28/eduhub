import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { LandingPage } from "@/components/home/LandingPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("EduHub: ubah catatanmu jadi petualangan belajar"),
    description: t(
      "Catatanmu jadi pulau berisi pelajaran singkat dan latihan dengan penjelasan. Untuk SD, SMP, dan SMA."
    ),
  };
}

export default function HomePage() {
  return <LandingPage />;
}
