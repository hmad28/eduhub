import type { Metadata } from "next";
import { LeaderboardClient } from "@/components/eduhub/LeaderboardClient";
import { requirePageUser } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";

export const metadata: Metadata = { title: "Peringkat | EduHub", robots: { index: false, follow: false } };

export default async function LeaderboardPage() {
  const { userId } = await requirePageUser();
  return <LeaderboardClient grade={(await getLearnerProfile(userId)).grade} />;
}
