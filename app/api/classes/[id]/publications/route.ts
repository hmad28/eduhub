import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, requestIdSchema, uuidSchema, withUser } from "@/lib/api-route";
import { requireTeacherMode } from "@/lib/api-limits";
import { publishToClass } from "@/lib/classroom/service";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    adventureId: uuidSchema,
    versionId: uuidSchema,
    expectedRevision: z.number().int().min(1),
    reviewConfirmed: z.literal(true),
    requestId: requestIdSchema,
  })
  .strict();

export const POST = withUser<{ id: string }>("Publish to class", async ({ request, userId, params }) => {
  requireTeacherMode();
  const body = await readBody(request, bodySchema);
  return apiOk(await publishToClass(userId, params.id, body), { status: 201 });
});
