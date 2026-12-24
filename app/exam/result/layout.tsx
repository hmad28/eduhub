// app/exam/result/layout.tsx
import { constructMetadata } from "@/lib/metadata";
import { ExamShell } from "@/components/exam/ExamShell";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return constructMetadata({
    title: t("Hasil Ujian"),
    description: t("Lihat nilai dan pembahasan lengkap ujianmu"),
    noIndex: true,
  });
}

export default function ResultLayout({ children }: { children: React.ReactNode }) {
  return <ExamShell>{children}</ExamShell>;
}
