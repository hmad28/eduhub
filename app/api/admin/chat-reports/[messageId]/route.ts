import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, uuidSchema, withUser } from "@/lib/api-route";
import { requireSuperadmin } from "@/lib/authz";
import { auditEvents, classMessages, db } from "@/lib/db";
import { eraseMessage, resolveReports } from "@/lib/classroom/chat";
import { ServiceError } from "@/lib/service-error";

const bodySchema = z.object({ action: z.enum(["delete", "dismiss"]) }).strict();

export const POST = withUser<{ messageId: string }>("Resolve chat report", async ({ request, userId, params }) => {
  await requireSuperadmin(userId);
  const messageId = uuidSchema.parse(params.messageId);
  const { action } = await readBody(request, bodySchema);
  const [message] = await db
    .select({ id: classMessages.id, classroomId: classMessages.classroomId })
    .from(classMessages)
    .where(eq(classMessages.id, messageId))
    .limit(1);
  if (!message) throw new ServiceError(404, "NOT_FOUND", "Pesan tidak ditemukan.");
  if (action === "delete") await eraseMessage(messageId);
  await resolveReports(messageId);
  await db.insert(auditEvents).values({
    actorId: userId,
    action: action === "delete" ? "admin.chat.delete" : "admin.chat.dismiss_report",
    targetType: "class_message",
    targetId: message.id,
    classId: message.classroomId,
    requestId: randomUUID(),
  });
  return apiOk({ resolved: true });
});
