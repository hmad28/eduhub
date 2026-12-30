import { ClassChat } from "@/components/eduhub/ClassChat";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Chat kelas"));

export default async function ClassChatPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto h-[calc(100dvh-var(--bars,0px))] max-w-[1300px] px-3.5 pb-[calc(14px+var(--safe,0px))] pt-[calc(12px+env(safe-area-inset-top))] md:h-dvh md:px-[clamp(24px,3.75vw,54px)] md:pb-8 md:pt-8">
      <ClassChat classId={(await params).id} backHref="/learn/classes" />
    </div>
  );
}
