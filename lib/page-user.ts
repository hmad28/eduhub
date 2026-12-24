// lib/page-user.ts
// Data pengguna untuk Server Component. Rute API tetap memeriksa aksesnya sendiri.
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { hasCapability } from "@/lib/authz";
import { isTeacherModeEnabled } from "@/lib/feature-flags";

export async function requirePageUser(): Promise<{ userId: string; name: string }> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return { userId: session.user.id, name: session.user.name?.trim() || "Penjelajah" };
}

export const isSuperadmin = (userId: string) => hasCapability(userId, "superadmin");

export async function isTeacher(userId: string): Promise<boolean> {
  return isTeacherModeEnabled() && (await hasCapability(userId, "teacher"));
}
