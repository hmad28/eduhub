import { apiOk } from "@/lib/api-response";
import { readBody, withUser } from "@/lib/api-route";
import { getLearnerProfile, patchLearnerProfile, profilePatchSchema } from "@/lib/progression/profile";

export const dynamic = "force-dynamic";

export const GET = withUser("Get learner profile", async ({ userId }) =>
  apiOk(await getLearnerProfile(userId))
);

export const PATCH = withUser("Patch learner profile", async ({ request, userId }) =>
  apiOk(await patchLearnerProfile(userId, await readBody(request, profilePatchSchema)))
);
