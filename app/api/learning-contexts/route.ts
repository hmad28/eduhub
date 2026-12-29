import { apiOk } from "@/lib/api-response";
import { withLearner } from "@/lib/api-route";
import { listLearningContexts } from "@/lib/adventure/contexts";

export const dynamic = "force-dynamic";

export const GET = withLearner("List learning contexts", async ({ userId }) =>
  apiOk(await listLearningContexts(userId))
);
