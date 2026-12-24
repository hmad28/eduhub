import type { Metadata } from "next";
import { LibraryClient } from "@/components/eduhub/LibraryClient";

export const metadata: Metadata = { title: "Pustaka | EduHub", robots: { index: false, follow: false } };

export default function LibraryPage() {
  return <LibraryClient />;
}
