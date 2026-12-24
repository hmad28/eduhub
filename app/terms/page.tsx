import { LegalPage } from "@/components/legal/LegalPage";
import { TERMS } from "@/components/legal/content";
import { getT } from "@/lib/i18n/server";
import { constructMetadata } from "@/lib/metadata";

export async function generateMetadata() {
  const t = await getT();
  return constructMetadata({ title: t(TERMS.title), description: t(TERMS.lead), path: "/terms" });
}

export default function TermsPage() {
  return <LegalPage document={TERMS} />;
}
