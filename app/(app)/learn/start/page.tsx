import { GradePicker } from "@/components/eduhub/GradePicker";
import { safeInternalRedirectPath } from "@/lib/authz/errors";
import { readLearner } from "@/lib/guest/session";
import { getLearnerProfile } from "@/lib/progression/profile";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Pilih kelas"));

export default async function StartPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [learner, { next }] = await Promise.all([readLearner(), searchParams]);
  const profile = learner ? await getLearnerProfile(learner.userId) : null;
  return <GradePicker initialLevel={profile?.educationLevel ?? null} initialGrade={profile?.grade ?? null} nextPath={safeInternalRedirectPath(next, "/learn")} />;
}
