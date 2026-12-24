import type { Metadata } from "next";
import { CreateAdventureClient } from "@/components/eduhub/CreateAdventureClient";
import { getSubject } from "@/lib/curriculum";
import { isTeacher, requirePageUser } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";

export const metadata: Metadata = { title: "Bikin petualangan | EduHub", robots: { index: false, follow: false } };

export default async function NewAdventurePage({
  searchParams,
}: {
  searchParams: Promise<{ mapel?: string; topik?: string; materi?: string; untuk?: string }>;
}) {
  const [{ userId }, query] = await Promise.all([requirePageUser(), searchParams]);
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
