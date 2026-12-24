import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, requestIdSchema, withUser } from "@/lib/api-route";
import { requireTeacherMode } from "@/lib/api-limits";
import { createClassroom, listClassrooms } from "@/lib/classroom/service";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(200).optional(),
    requestId: requestIdSchema,
  })
  .strict();

export const GET = withUser("List classes", async ({ userId }) => apiOk(await listClassrooms(userId)));

export const POST = withUser("Create class", async ({ request, userId }) => {
  requireTeacherMode();
  return apiOk(await createClassroom(userId, await readBody(request, bodySchema)), { status: 201 });
});
