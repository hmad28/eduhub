import type { Metadata } from "next";
import { GenerationClient } from "@/components/eduhub/GenerationClient";

export const metadata: Metadata = { title: "Menyusun petualangan | EduHub", robots: { index: false, follow: false } };

export default async function GenerationPage({ params }: { params: Promise<{ id: string }> }) {
  return <GenerationClient jobId={(await params).id} />;
}
