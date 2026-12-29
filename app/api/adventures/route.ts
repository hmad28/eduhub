import { apiOk } from "@/lib/api-response";
import { withLearner } from "@/lib/api-route";
import { listOwnedAdventures } from "@/lib/adventure/draft";

export const dynamic = "force-dynamic";

export const GET = withLearner("List owned adventures", async ({ userId }) =>
  apiOk(await listOwnedAdventures(userId))
);
