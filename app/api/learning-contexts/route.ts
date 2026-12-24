import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { listLearningContexts } from "@/lib/adventure/contexts";

export const dynamic = "force-dynamic";

export const GET = withUser("List learning contexts", async ({ userId }) =>
  apiOk(await listLearningContexts(userId))
);
