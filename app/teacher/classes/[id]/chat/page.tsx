import { ClassChat } from "@/components/eduhub/ClassChat";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Chat kelas"));

export default async function TeacherChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="h-[calc(100dvh-var(--bars,0px))] pb-[calc(12px+var(--safe,0px))] pt-[calc(6px+env(safe-area-inset-top))] max-md:-mx-1 max-md:-mb-10 max-md:-mt-6 md:-mb-[60px] md:-mt-[10px] md:h-[calc(100dvh-120px)] md:min-h-[440px] md:p-0">
      <ClassChat classId={id} backHref={`/teacher/classes/${id}`} />
    </div>
  );
}
