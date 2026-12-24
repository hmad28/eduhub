import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, requestIdSchema, withUser } from "@/lib/api-route";
import { enforceLimit } from "@/lib/api-limits";
import { joinClassroom } from "@/lib/classroom/service";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({ code: z.string().trim().min(6).max(24), requestId: requestIdSchema })
  .strict();

export const POST = withUser("Join class", async ({ request, userId }) => {
  await enforceLimit(request, "classJoin", userId);
  const { code } = await readBody(request, bodySchema);
  return apiOk(await joinClassroom(userId, code));
});
