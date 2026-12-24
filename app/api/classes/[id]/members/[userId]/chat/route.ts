import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, withUser } from "@/lib/api-route";
import { setMemberMuted } from "@/lib/classroom/chat";

const bodySchema = z.object({ muted: z.boolean() }).strict();

export const PATCH = withUser<{ id: string; userId: string }>("Mute class member", async ({ request, userId, params }) => {
  const { muted } = await readBody(request, bodySchema);
  await setMemberMuted(userId, params.id, params.userId, muted);
  return apiOk({ muted });
});
