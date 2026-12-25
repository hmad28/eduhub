import type { ReactNode } from "react";
import { AppShell } from "@/components/eduhub/AppShell";
import { auth } from "@/lib/auth";
import { isSuperadmin, isTeacher } from "@/lib/page-user";

/**
 * Satu kerangka untuk semua halaman murid, jadi menunya tetap di tempat saat pindah halaman.
 * Tamu bisa sampai ke sini cuma lewat latihan ujian; halaman lain sudah dijaga proxy.ts.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const userId = (await auth())?.user?.id;
  if (!userId) return children;
  const [teacher, superadmin] = await Promise.all([isTeacher(userId), isSuperadmin(userId)]);
  return (
    <AppShell isTeacher={teacher} isSuperadmin={superadmin}>
      {children}
    </AppShell>
  );
}
