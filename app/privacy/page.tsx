import { LegalPage } from "@/components/legal/LegalPage";
import { PRIVACY } from "@/components/legal/content";
import { getT } from "@/lib/i18n/server";
import { constructMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  const t = await getT();
  return constructMetadata({ title: t(PRIVACY.title), description: t(PRIVACY.lead), path: "/privacy" });
}

export default function PrivacyPage() {
  return <LegalPage document={PRIVACY} />;
}
