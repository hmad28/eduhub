// lib/adventure/issues.ts
import { and, eq } from "drizzle-orm";
import { requireLearningContextAccess } from "@/lib/authz";
import { db, issueReports, items } from "@/lib/db";
import { ServiceError } from "@/lib/service-error";

export async function reportIssue(
  userId: string,
  input: { contextId: string; itemId: string; reason: string; note?: string }
): Promise<{ id: string }> {
  const context = await requireLearningContextAccess(input.contextId, userId, {
    allowArchivedPublication: true,
  });
  const [item] = await db
    .select({ id: items.id })
    .from(items)
    .where(and(eq(items.id, input.itemId), eq(items.versionId, context.versionId)));
  if (!item) throw new ServiceError(404, "NOT_FOUND", "Soal tidak ditemukan.");
  const [report] = await db
    .insert(issueReports)
    .values({
      reporterId: userId,
      versionId: context.versionId,
      itemId: item.id,
      reasonCode: input.reason,
      note: input.note ?? null,
    })
    .returning({ id: issueReports.id });
  return report;
}
