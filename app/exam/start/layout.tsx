// app/exam/start/layout.tsx
import { constructMetadata } from "@/lib/metadata";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return constructMetadata({
    title: t("Ujian Berlangsung"),
    description: t("Kerjakan soal ujian dengan fokus dan teliti"),
    noIndex: true, // Don't index exam pages
  });
}

export default function ExamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
