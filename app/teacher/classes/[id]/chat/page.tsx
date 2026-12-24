import type { Metadata } from "next";
import { ClassChat } from "@/components/eduhub/ClassChat";

export const metadata: Metadata = { title: "Chat kelas | EduHub", robots: { index: false, follow: false } };

export default async function TeacherChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="-mb-14 -mt-6 h-[calc(100dvh-90px)] min-h-[440px]">
      <ClassChat classId={id} backHref={`/teacher/classes/${id}`} />
    </div>
  );
}
