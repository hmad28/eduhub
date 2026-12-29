import { apiError, apiOk } from "@/lib/api-response";
import { readBody, toErrorResponse, withLearner } from "@/lib/api-route";
import { readOrStartLearner } from "@/lib/guest/session";
import { getLearnerProfile, patchLearnerProfile, profilePatchSchema } from "@/lib/progression/profile";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export const GET = withLearner("Get learner profile", async ({ userId }) =>
  apiOk(await getLearnerProfile(userId))
);

/** Memilih kelas adalah awal mode coba: yang belum masuk dibuatkan sesi tamu di sini. */
export async function PATCH(request: NextRequest) {
  try {
    const patch = await readBody(request, profilePatchSchema);
    const learner = await readOrStartLearner(request);
    if (!learner) return apiError(429, "RATE_LIMITED", "Lagi ramai yang coba dari jaringan ini. Masuk dulu, atau coba lagi nanti.");
    const { userId } = learner;
    return apiOk(await patchLearnerProfile(userId, patch));
  } catch (error) {
    return toErrorResponse("Patch learner profile", error);
  }
}
