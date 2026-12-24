import { apiOk } from "@/lib/api-response";
import { readBody, withUser } from "@/lib/api-route";
import { enforceLimit, requireGeneration } from "@/lib/api-limits";
import {
  assertNoActiveJob,
  createGenerationJob,
  findExistingJob,
  generateRequestSchema,
  getJobStatus,
} from "@/lib/adventure/generation";
import { checkGenerationDailyQuotas } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Membuat job saja. Tahap AI dijalankan oleh /advance milik pembuatnya atau runner terjadwal. */
export const POST = withUser("Generate adventure", async ({ request, userId }) => {
  requireGeneration();
  const input = await readBody(request, generateRequestSchema);
  const { existing, inputHash } = await findExistingJob(userId, input);
  if (existing) return apiOk(await getJobStatus(userId, existing.id), { status: 202 });

  await enforceLimit(request, "adventureGenerate", userId);
  await assertNoActiveJob(userId);
  const overQuota = await checkGenerationDailyQuotas(userId);
  if (overQuota) return overQuota;
  return apiOk(await createGenerationJob(userId, input, inputHash), { status: 202 });
});
