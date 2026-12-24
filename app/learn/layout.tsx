import type { ReactNode } from "react";
import { AppShell } from "@/components/eduhub/AppShell";
import { isSuperadmin, isTeacher, requirePageUser } from "@/lib/page-user";

export default async function LearnLayout({ children }: { children: ReactNode }) {
  const { userId } = await requirePageUser();
  const [teacher, superadmin] = await Promise.all([isTeacher(userId), isSuperadmin(userId)]);
  return <AppShell isTeacher={teacher} isSuperadmin={superadmin}>{children}</AppShell>;
}
