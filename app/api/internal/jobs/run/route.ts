import { NextRequest } from "next/server";
import { apiOk } from "@/lib/api-response";
import { toErrorResponse } from "@/lib/api-route";
import { requireJobRunnerRequest } from "@/lib/authz";
import { purgeExpiredMessages, type ChatRetentionSummary } from "@/lib/classroom/chat";
import { getJobRunnerConfig, isGenerationEnabled } from "@/lib/feature-flags";
import { deleteExpiredGuests } from "@/lib/guest/data";
import { runJobBatch } from "@/lib/jobs/runner";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    requireJobRunnerRequest(request);

    // Pembersihan retensi chat 90 hari & tamu kedaluwarsa berjalan di luar saklar generate AI agar tetap jalan bila AI dijeda.
    let chatRetention: ChatRetentionSummary | null = null;
    try {
      chatRetention = await purgeExpiredMessages();
    } catch (retentionError) {
      console.error("Chat retention cleanup failed:", retentionError);
    }

    let expiredGuestsDeleted: number | null = null;
    try {
      expiredGuestsDeleted = await deleteExpiredGuests();
    } catch (guestCleanupError) {
      console.error("Expired guest cleanup failed:", guestCleanupError);
    }

    const batch = isGenerationEnabled()
      ? await runJobBatch(getJobRunnerConfig().maxBatchSize)
      : { claimed: 0, advanced: 0, completed: 0, failed: 0, cancelled: 0, skipped: 0 };

    return apiOk({
      ...batch,
      chatRetention,
      expiredGuestsDeleted,
      ...(isGenerationEnabled() ? {} : { generationPaused: true }),
    });
  } catch (error) {
    return toErrorResponse("Run jobs", error);
  }
}
