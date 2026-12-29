import { apiOk } from "@/lib/api-response";
import { withLearner } from "@/lib/api-route";
import { getJobStatus } from "@/lib/adventure/generation";

export const dynamic = "force-dynamic";

export const GET = withLearner<{ id: string }>("Get generation", async ({ userId, params }) =>
  apiOk(await getJobStatus(userId, params.id))
);
