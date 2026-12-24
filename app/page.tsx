import type { Metadata } from "next";
import { getT } from "@/lib/i18n/server";
import { LandingPage } from "@/components/home/LandingPage";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("EduHub: ubah catatanmu jadi petualangan belajar"),
    description: t(
      "Unggah materi atau pilih topik pelajaran SD, SMP, dan SMA. EduHub menyusunnya jadi pelajaran singkat, latihan dengan penjelasan, dan tantangan akhir."
    ),
  };
}

export default function HomePage() {
  return <LandingPage />;
}
