import type { Metadata } from "next";
import { ActivityPlayer } from "@/components/eduhub/ActivityPlayer";

export const metadata: Metadata = { title: "Aktivitas | EduHub", robots: { index: false, follow: false } };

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
