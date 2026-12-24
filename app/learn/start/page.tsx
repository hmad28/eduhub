import type { Metadata } from "next";
import { GradePicker } from "@/components/eduhub/GradePicker";
import { requirePageUser } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";

export const metadata: Metadata = { title: "Pilih kelas | EduHub", robots: { index: false, follow: false } };

export default async function StartPage() {
  const { userId } = await requirePageUser();
  const profile = await getLearnerProfile(userId);
  return <GradePicker initialLevel={profile.educationLevel} initialGrade={profile.grade} />;
}
