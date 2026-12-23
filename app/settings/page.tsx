import type { Metadata } from "next";
import { AppShell } from "@/components/eduhub/AppShell";
import { SettingsClient } from "@/components/eduhub/SettingsClient";

export const metadata: Metadata = {
  title: "Pengaturan & Profil | EduHub",
  description:
    "Atur foto profil, preferensi pengurangan gerak, suara opsional, zona waktu, dan kelola pustaka materi pribadimu di EduHub.",
  robots: { index: false, follow: false },
};

export default function SettingsPage() {
  return (
    <AppShell>
      <SettingsClient />
    </AppShell>
  );
}
