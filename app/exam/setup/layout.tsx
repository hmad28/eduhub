// app/exam/setup/layout.tsx
import { constructMetadata } from "@/lib/metadata";
import { AppShell } from "@/components/eduhub/AppShell";
import { auth } from "@/lib/auth";
import { isSuperadmin, isTeacher } from "@/lib/page-user";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return constructMetadata({
    title: t("Mulai Ujian"),
    description: t("Pilih jenjang, kelas, dan mata pelajaran untuk memulai ujian"),
  });
}

// Yang sudah masuk melihat menu aplikasi; tamu tetap bisa mencoba tanpa akun.
export default async function SetupLayout({ children }: { children: React.ReactNode }) {
  const userId = (await auth())?.user?.id;
  if (!userId) return children;
  const [teacher, superadmin] = await Promise.all([isTeacher(userId), isSuperadmin(userId)]);
  return (
    <AppShell isTeacher={teacher} isSuperadmin={superadmin}>
      {children}
    </AppShell>
  );
}
