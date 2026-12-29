import { CreateAdventureClient } from "@/components/eduhub/CreateAdventureClient";
import { getSubject } from "@/lib/curriculum";
import { isTeacher, requirePageLearner } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Bikin petualangan"));

export default async function NewAdventurePage({
  searchParams,
}: {
  searchParams: Promise<{ mapel?: string; topik?: string; materi?: string; untuk?: string }>;
}) {
  const [{ userId }, query] = await Promise.all([requirePageLearner(), searchParams]);
  const [profile, teacher] = await Promise.all([getLearnerProfile(userId), isTeacher(userId)]);
  const subject = query.mapel ? getSubject(query.mapel) : null;
  return (
    <CreateAdventureClient
      initialTopic={(query.topik ?? "").slice(0, 200)}
      initialMaterialId={query.materi ?? null}
      subjectName={subject?.name ?? null}
      theme={subject?.theme ?? "indigo"}
      backHref={subject ? `/learn/subjects/${subject.id}` : query.untuk === "guru" && teacher ? "/teacher" : "/learn"}
      grade={profile.grade}
      forTeacher={query.untuk === "guru" && teacher}
    />
  );
}
