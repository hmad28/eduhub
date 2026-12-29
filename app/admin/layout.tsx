import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { StudioAppBar, StudioFrame, StudioTabs } from "@/components/eduhub/teacher/StudioBars";
import { isSuperadmin, isTeacher, requirePageUser } from "@/lib/page-user";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { userId } = await requirePageUser();
  // 404, bukan 403, supaya halaman ini tidak ketahuan ada.
  if (!(await isSuperadmin(userId))) notFound();
  return (
    <StudioFrame>
      <StudioAppBar />
      {children}
      <StudioTabs isTeacher={await isTeacher(userId)} isSuperadmin />
    </StudioFrame>
  );
}
