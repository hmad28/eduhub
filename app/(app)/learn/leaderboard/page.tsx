import { LeaderboardClient } from "@/components/eduhub/LeaderboardClient";
import { GuestGate } from "@/components/eduhub/guest";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { requirePageLearner } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Peringkat"));

export default async function LeaderboardPage() {
  const { userId, isGuest } = await requirePageLearner();
  if (isGuest) {
    const t = await getT();
    return (
      <GuestGate mood="celebrate" title={t("Peringkat butuh akun")} next="/learn/leaderboard">
        {t("XP yang kamu kumpulkan sekarang ikut dihitung begitu kamu masuk.")}
      </GuestGate>
    );
  }
  return <LeaderboardClient grade={(await getLearnerProfile(userId)).grade} />;
}
