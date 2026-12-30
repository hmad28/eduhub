import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, requestIdSchema, uuidSchema, withLearner } from "@/lib/api-route";
import { getSession, startSession } from "@/lib/assessment/sessions";

export const dynamic = "force-dynamic";

const bodySchema = z
  .object({ nodeId: uuidSchema.optional(), recoveryId: uuidSchema.optional(), requestId: requestIdSchema })
  .strict()
  .refine((v) => Boolean(v.nodeId) !== Boolean(v.recoveryId), {
    message: "Pilih salah satu: node atau misi pemulihan.",
  });

export const POST = withLearner<{ id: string }>("Start session", async ({ request, userId, params }) => {
  const body = await readBody(request, bodySchema);
  // Isinya langsung ikut dikirim, supaya browser tidak perlu meminta dua kali.
  return apiOk(await getSession(await startSession(userId, params.id, body), userId));
});
