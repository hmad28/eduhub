// lib/page-user.ts
// Data pengguna untuk Server Component. Rute API tetap memeriksa aksesnya sendiri.
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { hasCapability } from "@/lib/authz";
import { readLearner, type Learner } from "@/lib/guest/session";
import { isTeacherModeEnabled } from "@/lib/feature-flags";

export async function requirePageUser(): Promise<{ userId: string; name: string }> {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return { userId: session.user.id, name: session.user.name?.trim() || "Penjelajah" };
}

/** Halaman yang boleh dicoba tanpa akun. Sesi coba yang habis dikembalikan ke pilih kelas. */
export async function requirePageLearner(): Promise<Learner> {
  return (await readLearner()) ?? redirect("/learn/start");
}

// cache(): kerangka dan halamannya bertanya hal yang sama dalam satu permintaan.
export const isSuperadmin = cache((userId: string) => hasCapability(userId, "superadmin"));

export const isTeacher = cache(async (userId: string): Promise<boolean> => isTeacherModeEnabled() && (await hasCapability(userId, "teacher")));
