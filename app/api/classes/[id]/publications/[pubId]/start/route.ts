import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, requestIdSchema, withUser } from "@/lib/api-route";
import { startPublication } from "@/lib/classroom/service";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ requestId: requestIdSchema }).strict();

export const POST = withUser<{ id: string; pubId: string }>(
  "Start publication",
  async ({ request, userId, params }) => {
    await readBody(request, bodySchema);
    return apiOk(await startPublication(userId, params.id, params.pubId));
  }
);
