import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { cancelJob } from "@/lib/adventure/generation";

export const dynamic = "force-dynamic";

export const POST = withUser<{ id: string }>("Cancel generation", async ({ userId, params }) =>
  apiOk(await cancelJob(userId, params.id))
);
