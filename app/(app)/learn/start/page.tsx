import { GradePicker } from "@/components/eduhub/GradePicker";
import { requirePageUser } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Pilih kelas"));

export default async function StartPage() {
  const { userId } = await requirePageUser();
  const profile = await getLearnerProfile(userId);
  return <GradePicker initialLevel={profile.educationLevel} initialGrade={profile.grade} />;
}
