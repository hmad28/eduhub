import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, requestIdSchema, withUser } from "@/lib/api-route";
import { requireTeacherMode } from "@/lib/api-limits";
import { revokeMember } from "@/lib/classroom/service";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ requestId: requestIdSchema }).strict();

export const POST = withUser<{ id: string; userId: string }>(
  "Revoke member",
  async ({ request, userId, params }) => {
    requireTeacherMode();
    const { requestId } = await readBody(request, bodySchema);
    return apiOk(await revokeMember(userId, params.id, params.userId, requestId));
  }
);
