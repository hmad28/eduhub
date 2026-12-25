import { GenerationClient } from "@/components/eduhub/GenerationClient";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Menyusun petualangan"));

export default async function GenerationPage({ params }: { params: Promise<{ id: string }> }) {
  return <GenerationClient jobId={(await params).id} />;
}
