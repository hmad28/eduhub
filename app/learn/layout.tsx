import type { ReactNode } from "react";
import { AppShell } from "@/components/eduhub/AppShell";

export default function LearnLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
