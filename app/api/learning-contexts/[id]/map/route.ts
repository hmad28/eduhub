import { apiOk } from "@/lib/api-response";
import { withLearner } from "@/lib/api-route";
import { requireLearningContextAccess } from "@/lib/authz";
import { getJourneyMap } from "@/lib/adventure/contexts";

export const dynamic = "force-dynamic";

export const GET = withLearner<{ id: string }>("Get journey map", async ({ userId, params }) => {
  await requireLearningContextAccess(params.id, userId);
  return apiOk(await getJourneyMap(params.id));
});
