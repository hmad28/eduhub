import { JourneyMapClient } from "@/components/eduhub/JourneyMapClient";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Peta petualangan"));

export default async function AdventurePage({ params }: { params: Promise<{ id: string }> }) {
  return <JourneyMapClient contextId={(await params).id} />;
}
