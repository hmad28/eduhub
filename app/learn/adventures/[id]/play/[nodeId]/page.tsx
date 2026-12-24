import { ActivityPlayer } from "@/components/eduhub/ActivityPlayer";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Aktivitas"));

export default async function PlayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; nodeId: string }>;
  searchParams: Promise<{ misi?: string }>;
}) {
  const [{ id, nodeId }, { misi }] = await Promise.all([params, searchParams]);
  // /play/pemulihan?misi=... memutar misi pemulihan; selain itu satu pos di peta.
  const recoveryId = nodeId === "pemulihan" ? (misi ?? "") : undefined;
  return <ActivityPlayer key={recoveryId ?? nodeId} contextId={id} nodeId={nodeId} recoveryId={recoveryId} />;
}
