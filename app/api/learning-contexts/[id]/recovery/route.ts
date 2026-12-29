import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, requestIdSchema, uuidSchema, withLearner } from "@/lib/api-route";
import { startRecovery } from "@/lib/assessment/sessions";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ topicId: uuidSchema, requestId: requestIdSchema }).strict();

export const POST = withLearner<{ id: string }>("Start recovery", async ({ request, userId, params }) => {
  const { topicId } = await readBody(request, bodySchema);
  return apiOk(await startRecovery(userId, params.id, topicId));
});
