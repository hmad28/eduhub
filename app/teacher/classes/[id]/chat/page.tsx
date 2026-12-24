import { ClassChat } from "@/components/eduhub/ClassChat";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Chat kelas"));

export default async function TeacherChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="-mb-14 -mt-6 h-[calc(100dvh-90px)] min-h-[440px]">
      <ClassChat classId={id} backHref={`/teacher/classes/${id}`} />
    </div>
  );
}
