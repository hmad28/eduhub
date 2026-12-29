import { apiOk } from "@/lib/api-response";
import { withLearner } from "@/lib/api-route";
import { getSession } from "@/lib/assessment/sessions";

export const dynamic = "force-dynamic";

export const GET = withLearner<{ id: string }>("Get activity", async ({ userId, params }) =>
  apiOk(await getSession(params.id, userId))
);
