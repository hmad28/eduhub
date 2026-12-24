import type { Metadata } from "next";
import { AppShell } from "@/components/eduhub/AppShell";
import { SettingsClient, type ProfileTab } from "@/components/eduhub/SettingsClient";
import { isSuperadmin, isTeacher, requirePageUser } from "@/lib/page-user";
import { getLearnerProfile } from "@/lib/progression/profile";

export const metadata: Metadata = { title: "Profil | EduHub", robots: { index: false, follow: false } };

const TABS: ProfileTab[] = ["perjalanan", "ujian", "pengaturan"];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const [{ userId, name }, { tab }] = await Promise.all([requirePageUser(), searchParams]);
  const [profile, teacher, superadmin] = await Promise.all([
    getLearnerProfile(userId),
    isTeacher(userId),
    isSuperadmin(userId),
  ]);
  return (
    <AppShell isTeacher={teacher} isSuperadmin={superadmin}>
      <SettingsClient name={name} profile={profile} isTeacher={teacher} isSuperadmin={superadmin} initialTab={TABS.find((item) => item === tab) ?? "perjalanan"} />
    </AppShell>
  );
}
