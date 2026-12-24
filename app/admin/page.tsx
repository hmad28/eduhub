import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminDashboard } from "@/components/eduhub/admin/AdminDashboard";
import { TeacherHeader } from "@/components/eduhub/teacher/TeacherHeader";
import { isSuperadmin, requirePageUser } from "@/lib/page-user";

export const metadata: Metadata = { title: "Superadmin | EduHub", robots: { index: false, follow: false } };

export default async function AdminPage() {
  const { userId, name } = await requirePageUser();
  // 404, bukan 403, supaya halaman ini tidak ketahuan ada.
  if (!(await isSuperadmin(userId))) notFound();
  return (
    <div className="eh min-h-dvh bg-white">
      <TeacherHeader name={`${name}, superadmin`} homeHref="/admin" homeLabel="Superadmin EduHub" linkHref="/learn" linkLabel="Halaman belajar" />
      <main className="mx-auto flex max-w-[1180px] flex-col gap-6 px-5 pb-16 pt-8 md:px-7">
        <AdminDashboard />
      </main>
    </div>
  );
}
