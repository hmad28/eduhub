import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SubjectClient } from "@/components/eduhub/SubjectClient";
import { getBooks, getSubject, getSubjects } from "@/lib/curriculum";
import { requirePageUser } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";

type Props = { params: Promise<{ subject: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const subject = getSubject((await params).subject);
  return { title: `${subject?.name ?? "Mapel"} | EduHub`, robots: { index: false, follow: false } };
}

export default async function SubjectPage({ params }: Props) {
  const subject = getSubject((await params).subject);
  if (!subject) notFound();
  const { userId } = await requirePageUser();
  const { educationLevel, grade } = await getLearnerProfile(userId);
  if (!educationLevel || !grade) redirect("/learn/start");
  return (
    <SubjectClient
      key={subject.id}
      level={educationLevel}
      grade={grade}
      subject={subject}
      subjects={getSubjects(educationLevel, grade)}
      books={getBooks(educationLevel, grade, subject.id)}
    />
  );
}
