import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { getClassProgress } from "@/lib/classroom/service";

export const dynamic = "force-dynamic";

export const GET = withUser<{ id: string; pubId: string }>(
  "Get class progress",
  async ({ userId, params }) => apiOk(await getClassProgress(userId, params.id, params.pubId))
);
