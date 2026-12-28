import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { TeacherHeader } from "@/components/eduhub/teacher/TeacherHeader";
import { StudioAppBar, StudioFrame, StudioTabs } from "@/components/eduhub/teacher/StudioBars";
import { isSuperadmin, isTeacher, requirePageUser } from "@/lib/page-user";
import { msg } from "@/lib/i18n/translate";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { userId, name } = await requirePageUser();
  // 404, bukan 403, supaya halaman ini tidak ketahuan ada.
  if (!(await isSuperadmin(userId))) notFound();
  return (
    <StudioFrame>
      <TeacherHeader name={`${name}, superadmin`} homeHref="/admin" homeLabel={msg("Superadmin EduHub")} linkHref="/learn" linkLabel={msg("Halaman belajar")} />
      <StudioAppBar />
      <main className="mx-auto flex max-w-[1180px] flex-col gap-6 px-5 pb-10 pt-4 md:px-7 md:pb-16 md:pt-8">{children}</main>
      <StudioTabs isTeacher={await isTeacher(userId)} isSuperadmin />
    </StudioFrame>
  );
}
