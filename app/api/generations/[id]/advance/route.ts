import { apiOk } from "@/lib/api-response";
import { withLearner } from "@/lib/api-route";
import { requireGeneration } from "@/lib/api-limits";
import { getJobStatus } from "@/lib/adventure/generation";
import { advanceJob } from "@/lib/jobs/runner";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Menjalankan paling banyak satu tahap job milik sendiri, lalu mengembalikan statusnya.
 * Menggantikan cron menit-an di hosting yang tidak menyediakannya (docs/08); lease di database
 * mencegah tahap yang sama berjalan dua kali.
 */
export const POST = withLearner<{ id: string }>("Advance generation", async ({ userId, params }) => {
  requireGeneration();
  await getJobStatus(userId, params.id);
  await advanceJob(params.id);
  return apiOk(await getJobStatus(userId, params.id));
});
