import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { enforceLimit, requireGeneration } from "@/lib/api-limits";
import { assertNoActiveJob, retryJob } from "@/lib/adventure/generation";
import { checkGenerationDailyQuotas } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export const POST = withUser<{ id: string }>("Retry generation", async ({ request, userId, params }) => {
  requireGeneration();
  await enforceLimit(request, "adventureGenerate", userId);
  await assertNoActiveJob(userId);
  const overQuota = await checkGenerationDailyQuotas(userId);
  if (overQuota) return overQuota;
  return apiOk(await retryJob(userId, params.id), { status: 202 });
});
