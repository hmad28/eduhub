import { apiOk } from "@/lib/api-response";
import { withLearner } from "@/lib/api-route";
import { enforceLimit, requireGeneration } from "@/lib/api-limits";
import { assertNoActiveJob, retryJob } from "@/lib/adventure/generation";
import { refundEnergy, spendEnergy } from "@/lib/energy";
import { checkGenerationDailyQuotas } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export const POST = withLearner<{ id: string }>("Retry generation", async ({ request, userId, isGuest, params }) => {
  requireGeneration();
  await enforceLimit(request, "adventureGenerate", isGuest ? null : userId);
  await assertNoActiveJob(userId);
  const overQuota = await checkGenerationDailyQuotas({ isGuest });
  if (overQuota) return overQuota;
  // Energinya sudah dikembalikan waktu gagal, jadi mencoba lagi memakainya lagi.
  await spendEnergy({ userId, isGuest });
  try {
    return apiOk(await retryJob(userId, params.id), { status: 202 });
  } catch (error) {
    await refundEnergy(userId);
    throw error;
  }
});
