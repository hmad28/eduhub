import { LeaderboardClient } from "@/components/eduhub/LeaderboardClient";
import { requirePageUser } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Peringkat"));

export default async function LeaderboardPage() {
  const { userId } = await requirePageUser();
  return <LeaderboardClient grade={(await getLearnerProfile(userId)).grade} />;
}
