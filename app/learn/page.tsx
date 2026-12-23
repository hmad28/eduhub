import type { Metadata } from "next";
import { LearnHomeClient } from "@/components/eduhub/LearnHomeClient";

export const metadata: Metadata = {
  title: "Ruang Belajar | EduHub",
  description:
    "Lanjutkan petualangan belajar, pantau ringkasan XP dan streak, serta akses cepat latihan UjianKu klasik.",
  robots: { index: false, follow: false },
};

export default function LearnPage() {
  return <LearnHomeClient />;
}
