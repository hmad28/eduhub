import { ClassChat } from "@/components/eduhub/ClassChat";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Chat kelas"));

export default async function ClassChatPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto h-[calc(100dvh-134px-env(safe-area-inset-bottom))] max-w-[940px] px-4 pb-3 pt-3 md:h-dvh md:px-7 md:pb-6 md:pt-6">
      <ClassChat classId={(await params).id} backHref="/learn/classes" />
    </div>
  );
}
