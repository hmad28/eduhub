import { apiOk } from "@/lib/api-response";
import { readBody, withLearner } from "@/lib/api-route";
import { enforceLimit, requireGeneration } from "@/lib/api-limits";
import {
  assertNoActiveJob,
  createGenerationJob,
  findExistingJob,
  generateRequestSchema,
  getJobStatus,
} from "@/lib/adventure/generation";
import { findReadyTopic } from "@/lib/adventure/ready-topics";
import { refundEnergy, spendEnergy } from "@/lib/energy";
import { checkGenerationDailyQuotas } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Membuat job saja. Tahap AI dijalankan oleh /advance milik pembuatnya atau runner terjadwal. */
export const POST = withLearner("Generate adventure", async ({ request, userId, isGuest }) => {
  requireGeneration();
  const input = await readBody(request, generateRequestSchema);
  const { existing, inputHash } = await findExistingJob(userId, input);
  if (existing) return apiOk(await getJobStatus(userId, existing.id), { status: 202 });

  await enforceLimit(request, "adventureGenerate", isGuest ? null : userId);
  await assertNoActiveJob(userId);
  // Topik siap pakai tidak memanggil AI, jadi tidak memakai energi maupun jatah harian.
  if (findReadyTopic(input)) return apiOk(await createGenerationJob(userId, input, inputHash), { status: 202 });
  const overQuota = await checkGenerationDailyQuotas({ isGuest });
  if (overQuota) return overQuota;
  await spendEnergy({ userId, isGuest });
  try {
    return apiOk(await createGenerationJob(userId, input, inputHash), { status: 202 });
  } catch (error) {
    await refundEnergy(userId);
    throw error;
  }
});
