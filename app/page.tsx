import type { Metadata } from "next";
import { LandingPage } from "@/components/home/LandingPage";

export const metadata: Metadata = {
  title: "EduHub: ubah catatanmu jadi petualangan belajar",
  description:
    "Unggah materi atau pilih topik pelajaran SD, SMP, dan SMA. EduHub menyusunnya jadi pelajaran singkat, latihan dengan penjelasan, dan tantangan akhir.",
};

export default function HomePage() {
  return <LandingPage />;
}
