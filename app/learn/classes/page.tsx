import type { Metadata } from "next";
import { ClassesClient } from "@/components/eduhub/ClassesClient";

export const metadata: Metadata = { title: "Kelas | EduHub", robots: { index: false, follow: false } };

export default function ClassesPage() {
  return <ClassesClient />;
}
