import type { ReactNode } from "react";
import { AppShell } from "@/components/eduhub/AppShell";
import { auth } from "@/lib/auth";
import { isSuperadmin, isTeacher } from "@/lib/page-user";

/** Yang sudah masuk melihat menu aplikasi; tamu tetap bisa mencoba tanpa akun. */
export async function ExamShell({ children }: { children: ReactNode }) {
  const userId = (await auth())?.user?.id;
  if (!userId) return children;
  const [teacher, superadmin] = await Promise.all([isTeacher(userId), isSuperadmin(userId)]);
  return (
    <AppShell isTeacher={teacher} isSuperadmin={superadmin}>
      {children}
    </AppShell>
  );
}
