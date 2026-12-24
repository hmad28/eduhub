import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LearnHomeClient } from "@/components/eduhub/LearnHomeClient";
import { getSubjects } from "@/lib/curriculum";
import { isTeacher, requirePageUser } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";

export const metadata: Metadata = { title: "Belajar | EduHub", robots: { index: false, follow: false } };

export default async function LearnPage() {
  const { userId } = await requirePageUser();
  const { educationLevel, grade } = await getLearnerProfile(userId);
  if (!educationLevel || !grade) redirect((await isTeacher(userId)) ? "/teacher" : "/learn/start");
  return <LearnHomeClient level={educationLevel} grade={grade} subjects={getSubjects(educationLevel, grade)} />;
}
