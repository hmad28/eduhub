import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, withLearner } from "@/lib/api-route";
import { enforceLimit } from "@/lib/api-limits";
import { submittedAnswerSchema } from "@/lib/assessment/grading";
import { checkAnswer } from "@/lib/assessment/sessions";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ answer: submittedAnswerSchema }).strict();

export const POST = withLearner<{ id: string }>("Check answer", async ({ request, userId, params }) => {
  await enforceLimit(request, "activityCheck", userId);
  const { answer } = await readBody(request, bodySchema);
  return apiOk(await checkAnswer(params.id, userId, answer));
});
