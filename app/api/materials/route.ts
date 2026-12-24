import { NextRequest } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { adventureVersions, db, materials, sourceSnapshots } from "@/lib/db";
import { apiError, apiOk } from "@/lib/api-response";
import { limitCaller } from "@/lib/rate-limit";
import type { MaterialListItem } from "@/types/eduhub";

export const dynamic = "force-dynamic";

const querySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "limit";
    fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
  }
  return fieldErrors;
}

/** Lists the signed-in user's own materials. Other users' rows are never exposed. */
export async function GET(request: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return apiError(401, "UNAUTHORIZED", "Silakan login untuk melihat materi.");
  }

  const limited = await limitCaller(request, "materialsRead", userId);
  if (limited) return limited;

  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return apiError(400, "INVALID_INPUT", "Parameter daftar materi tidak valid.", {
      fieldErrors: fieldErrorsFrom(parsed.error),
    });
  }

  try {
    const rows = await db
      .select({
        id: materials.id,
        fileName: materials.fileName,
        charCount: materials.charCount,
        storageKey: materials.storageKey,
        createdAt: materials.createdAt,
        hasAdventure: sql<boolean>`exists (select 1 from ${sourceSnapshots} s join ${adventureVersions} v on v.source_snapshot_id = s.id where s.material_id = "materials"."id")`,
      })
      .from(materials)
      .where(eq(materials.userId, userId))
      .orderBy(desc(materials.createdAt), desc(materials.id))
      .limit(parsed.data.limit);

    const items: MaterialListItem[] = rows.map((row) => ({
      id: row.id,
      fileName: row.fileName,
      charCount: row.charCount,
      hasRawFile: Boolean(row.storageKey),
      hasAdventure: row.hasAdventure,
      createdAt: row.createdAt.toISOString(),
    }));

    return apiOk(items);
  } catch (error) {
    console.error("List materials failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Gagal mengambil daftar materi. Coba lagi.");
  }
}
