import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, withUser } from "@/lib/api-route";
import { enforceLimit } from "@/lib/api-limits";
import { reportMessage } from "@/lib/classroom/chat";

const bodySchema = z.object({ reason: z.enum(["rude", "unsafe", "spam"]) }).strict();

export const POST = withUser<{ id: string; messageId: string }>("Report class message", async ({ request, userId, params }) => {
  await enforceLimit(request, "issueReport", userId);
  const { reason } = await readBody(request, bodySchema);
  await reportMessage(userId, params.id, params.messageId, reason);
  return apiOk({ reported: true });
});
