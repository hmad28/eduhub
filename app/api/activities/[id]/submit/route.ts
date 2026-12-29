import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, requestIdSchema, withLearner } from "@/lib/api-route";
import { enforceLimit } from "@/lib/api-limits";
import { submittedAnswerSchema } from "@/lib/assessment/grading";
import { submitSession } from "@/lib/assessment/sessions";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({ answers: z.array(submittedAnswerSchema).max(30), requestId: requestIdSchema })
  .strict();

export const POST = withLearner<{ id: string }>("Submit activity", async ({ request, userId, params }) => {
  await enforceLimit(request, "activitySubmit", userId);
  const { answers } = await readBody(request, bodySchema);
  return apiOk(await submitSession(params.id, userId, answers));
});
