import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { dismissReports } from "@/lib/classroom/chat";

export const POST = withUser<{ id: string; messageId: string }>("Dismiss message reports", async ({ userId, params }) => {
  await dismissReports(userId, params.id, params.messageId);
  return apiOk({ resolved: true });
});
