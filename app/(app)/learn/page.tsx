import { redirect } from "next/navigation";
import { LearnHomeClient } from "@/components/eduhub/LearnHomeClient";
import { getSubjects } from "@/lib/curriculum";
import { isTeacher, requirePageLearner } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";
import { pageMetadata } from "@/lib/i18n/server";
import { msg } from "@/lib/i18n/translate";

export const generateMetadata = pageMetadata(msg("Belajar"));

export default async function LearnPage() {
  const { userId } = await requirePageLearner();
  const { educationLevel, grade } = await getLearnerProfile(userId);
  if (!educationLevel || !grade) redirect((await isTeacher(userId)) ? "/teacher" : "/learn/start");
  return <LearnHomeClient level={educationLevel} grade={grade} subjects={getSubjects(educationLevel, grade)} />;
}
