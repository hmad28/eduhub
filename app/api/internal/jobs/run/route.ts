import { NextRequest } from "next/server";
import { apiOk } from "@/lib/api-response";
import { toErrorResponse } from "@/lib/api-route";
import { requireGeneration } from "@/lib/api-limits";
import { requireJobRunnerRequest } from "@/lib/authz";
import { getJobRunnerConfig } from "@/lib/feature-flags";
import { runJobBatch } from "@/lib/jobs/runner";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    requireJobRunnerRequest(request);
    requireGeneration();
    return apiOk(await runJobBatch(getJobRunnerConfig().maxBatchSize));
  } catch (error) {
    return toErrorResponse("Run jobs", error);
  }
}
