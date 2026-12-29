import { SettingsClient, type ProfileTab } from "@/components/eduhub/SettingsClient";
import { GuestProfile } from "@/components/eduhub/guest";
import { GuestMenu } from "@/components/eduhub/GuestMenu";
import { getGuestSummary } from "@/lib/guest/data";
import { isSuperadmin, isTeacher, requirePageLearner, requirePageUser } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Profil"));

const TABS: ProfileTab[] = ["perjalanan", "ujian", "pengaturan"];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const learner = await requirePageLearner();
  if (learner.isGuest) {
    return (
      <GuestProfile summary={await getGuestSummary(learner.userId)}>
        <GuestMenu />
      </GuestProfile>
    );
  }
  const [{ userId, name }, { tab }] = await Promise.all([requirePageUser(), searchParams]);
  const [profile, teacher, superadmin] = await Promise.all([
    getLearnerProfile(userId),
    isTeacher(userId),
    isSuperadmin(userId),
  ]);
  return (
    <SettingsClient name={name} profile={profile} isTeacher={teacher} isSuperadmin={superadmin} initialTab={TABS.find((item) => item === tab) ?? "perjalanan"} />
  );
}
