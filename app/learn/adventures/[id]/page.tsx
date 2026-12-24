import type { Metadata } from "next";
import { JourneyMapClient } from "@/components/eduhub/JourneyMapClient";

export const metadata: Metadata = { title: "Peta petualangan | EduHub", robots: { index: false, follow: false } };

export default async function AdventurePage({ params }: { params: Promise<{ id: string }> }) {
  return <JourneyMapClient contextId={(await params).id} />;
}
