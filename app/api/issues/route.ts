import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, uuidSchema, withLearner } from "@/lib/api-route";
import { enforceLimit } from "@/lib/api-limits";
import { reportIssue } from "@/lib/adventure/issues";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    contextId: uuidSchema,
    itemId: uuidSchema,
    reason: z.enum(["wrong_answer", "confusing", "inappropriate"]),
    note: z.string().trim().max(1000).optional(),
  })
  .strict();

export const POST = withLearner("Report issue", async ({ request, userId }) => {
  await enforceLimit(request, "issueReport", userId);
  return apiOk(await reportIssue(userId, await readBody(request, bodySchema)), { status: 201 });
});
