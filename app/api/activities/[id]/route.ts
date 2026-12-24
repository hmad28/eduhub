import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { getSession } from "@/lib/assessment/sessions";

export const dynamic = "force-dynamic";

export const GET = withUser<{ id: string }>("Get activity", async ({ userId, params }) =>
  apiOk(await getSession(params.id, userId))
);
