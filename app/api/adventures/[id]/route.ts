import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { deleteAdventure } from "@/lib/adventure/draft";

export const dynamic = "force-dynamic";

export const DELETE = withUser<{ id: string }>("Delete adventure", async ({ userId, params }) =>
  apiOk(await deleteAdventure(userId, params.id))
);
