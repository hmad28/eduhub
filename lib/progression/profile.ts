// lib/progression/profile.ts
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, learnerProfiles } from "@/lib/db";
import type { LearnerProfileDTO } from "@/types/eduhub";

const GRADES = { SD: [1, 6], SMP: [7, 9], SMA: [10, 12] } as const;

export const profilePatchSchema = z
  .object({
    educationLevel: z.enum(["SD", "SMP", "SMA"]).optional(),
    grade: z.number().int().min(1).max(12).optional(),
    leaderboardVisible: z.boolean().optional(),
  })
  .strict()
  .refine((v) => (v.educationLevel === undefined) === (v.grade === undefined), {
    message: "Jenjang dan kelas harus dikirim bersama.",
  })
  .refine(
    (v) =>
      v.educationLevel === undefined ||
      v.grade === undefined ||
      (v.grade >= GRADES[v.educationLevel][0] && v.grade <= GRADES[v.educationLevel][1]),
    { message: "Kelas tidak cocok dengan jenjangnya." }
  );

function toDto(row: typeof learnerProfiles.$inferSelect | undefined): LearnerProfileDTO {
  return {
    educationLevel: (row?.educationLevel as LearnerProfileDTO["educationLevel"]) ?? null,
    grade: row?.grade ?? null,
    leaderboardVisible: row?.leaderboardVisible ?? true,
  };
}

export async function getLearnerProfile(userId: string): Promise<LearnerProfileDTO> {
  const [row] = await db.select().from(learnerProfiles).where(eq(learnerProfiles.userId, userId));
  return toDto(row);
}

export async function patchLearnerProfile(
  userId: string,
  patch: z.infer<typeof profilePatchSchema>
): Promise<LearnerProfileDTO> {
  const set = { ...patch, updatedAt: new Date() };
  const [row] = await db
    .insert(learnerProfiles)
    .values({ userId, ...set })
    .onConflictDoUpdate({ target: learnerProfiles.userId, set })
    .returning();
  return toDto(row);
}
