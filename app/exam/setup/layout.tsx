// app/exam/setup/layout.tsx
import { constructMetadata } from "@/lib/metadata";
import { ExamShell } from "@/components/exam/ExamShell";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return constructMetadata({
    title: t("Mulai Ujian"),
    description: t("Pilih jenjang, kelas, dan mata pelajaran untuk memulai ujian"),
  });
}

export default function SetupLayout({ children }: { children: React.ReactNode }) {
  return <ExamShell>{children}</ExamShell>;
}
