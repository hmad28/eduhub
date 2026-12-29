import type { ReactNode } from "react";
import { AppShell } from "@/components/eduhub/AppShell";
import { ClaimGuest } from "@/components/eduhub/guest";
import { ViewerProvider } from "@/components/eduhub/Viewer";
import { getGuestSummary } from "@/lib/guest/data";
import { readGuestId, readLearner } from "@/lib/guest/session";
import { isSuperadmin, isTeacher } from "@/lib/page-user";

/**
 * Satu kerangka untuk semua halaman murid, jadi menunya tetap di tempat saat pindah halaman.
 * Yang belum mulai mencoba cuma sampai ke pilih kelas dan latihan ujian; halaman lain sudah dijaga proxy.ts.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const learner = await readLearner();
  if (!learner) return <ViewerProvider viewer="none">{children}</ViewerProvider>;
  if (learner.isGuest) {
    return (
      <ViewerProvider viewer="guest">
        <AppShell isTeacher={false} isSuperadmin={false}>
          {children}
        </AppShell>
      </ViewerProvider>
    );
  }
  const [teacher, superadmin, guestId] = await Promise.all([isTeacher(learner.userId), isSuperadmin(learner.userId), readGuestId()]);
  return (
    <ViewerProvider viewer="account">
      <AppShell isTeacher={teacher} isSuperadmin={superadmin}>
        {children}
      </AppShell>
      {guestId ? <ClaimGuest summary={await getGuestSummary(guestId)} /> : null}
    </ViewerProvider>
  );
}
