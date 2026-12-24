import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { deleteMessage } from "@/lib/classroom/chat";

export const DELETE = withUser<{ id: string; messageId: string }>("Delete class message", async ({ userId, params }) => {
  await deleteMessage(userId, params.id, params.messageId);
  return apiOk({ deleted: true });
});
