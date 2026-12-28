import { ClassChat } from "@/components/eduhub/ClassChat";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Chat kelas"));

export default async function ClassChatPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto h-[calc(100dvh-var(--bars,0px))] max-w-[940px] px-4 pb-[calc(12px+var(--safe,0px))] pt-[calc(6px+env(safe-area-inset-top))] md:h-dvh md:px-7 md:pb-6 md:pt-6">
      <ClassChat classId={(await params).id} backHref="/learn/classes" />
    </div>
  );
}
