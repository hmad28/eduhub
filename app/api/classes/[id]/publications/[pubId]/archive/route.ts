import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, requestIdSchema, withUser } from "@/lib/api-route";
import { requireTeacherMode } from "@/lib/api-limits";
import { archivePublication } from "@/lib/classroom/service";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ requestId: requestIdSchema }).strict();

export const POST = withUser<{ id: string; pubId: string }>(
  "Archive publication",
  async ({ request, userId, params }) => {
    requireTeacherMode();
    const { requestId } = await readBody(request, bodySchema);
    return apiOk(await archivePublication(userId, params.id, params.pubId, requestId));
  }
);
