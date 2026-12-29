import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, requestIdSchema, uuidSchema, withLearner } from "@/lib/api-route";
import { activateAdventure } from "@/lib/adventure/draft";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({ versionId: uuidSchema, expectedRevision: z.number().int().min(1), requestId: requestIdSchema })
  .strict();

export const POST = withLearner<{ id: string }>("Activate adventure", async ({ request, userId, params }) =>
  apiOk(await activateAdventure(userId, params.id, await readBody(request, bodySchema)))
);
