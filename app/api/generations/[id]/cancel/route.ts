import { apiOk } from "@/lib/api-response";
import { withLearner } from "@/lib/api-route";
import { cancelJob } from "@/lib/adventure/generation";

export const dynamic = "force-dynamic";

export const POST = withLearner<{ id: string }>("Cancel generation", async ({ userId, params }) =>
  apiOk(await cancelJob(userId, params.id))
);
