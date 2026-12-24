import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { markChatRead } from "@/lib/classroom/chat";

export const POST = withUser<{ id: string }>("Mark chat read", async ({ userId, params }) => {
  await markChatRead(userId, params.id);
  return apiOk({ read: true });
});
