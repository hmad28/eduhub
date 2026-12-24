import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { getJobStatus } from "@/lib/adventure/generation";

export const dynamic = "force-dynamic";

export const GET = withUser<{ id: string }>("Get generation", async ({ userId, params }) =>
  apiOk(await getJobStatus(userId, params.id))
);
