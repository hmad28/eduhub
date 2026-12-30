import { apiOk } from "@/lib/api-response";
import { withLearner } from "@/lib/api-route";
import { requireLearningContextAccess } from "@/lib/authz";
import { getJourneyMap } from "@/lib/adventure/contexts";

export const dynamic = "force-dynamic";

export const GET = withLearner<{ id: string }>("Get journey map", async ({ userId, params }) => {
  const access = await Promise.allSettled([requireLearningContextAccess(params.id, userId), getJourneyMap(params.id)]);
  // Penolakan akses selalu didahulukan daripada hasil atau galat dari petanya.
  if (access[0].status === "rejected") throw access[0].reason;
  if (access[1].status === "rejected") throw access[1].reason;
  return apiOk(access[1].value);
});
