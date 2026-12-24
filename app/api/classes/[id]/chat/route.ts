import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { readBody, uuidSchema, withUser } from "@/lib/api-route";
import { enforceLimit } from "@/lib/api-limits";
import { getChat, sendMessage, setChatEnabled } from "@/lib/classroom/chat";

type Params = { id: string };
const sendSchema = z.object({ id: uuidSchema, body: z.string().max(2000) }).strict();
const settingSchema = z.object({ enabled: z.boolean() }).strict();

export const GET = withUser<Params>("Get class chat", async ({ request, userId, params }) => {
  const before = uuidSchema.optional().parse(request.nextUrl.searchParams.get("before") ?? undefined);
  return apiOk(await getChat(userId, params.id, before));
});

export const POST = withUser<Params>("Send class message", async ({ request, userId, params }) => {
  await enforceLimit(request, "chatSend", userId);
  return apiOk(await sendMessage(userId, params.id, await readBody(request, sendSchema)), { status: 201 });
});

export const PATCH = withUser<Params>("Update class chat", async ({ request, userId, params }) => {
  const { enabled } = await readBody(request, settingSchema);
  await setChatEnabled(userId, params.id, enabled);
  return apiOk({ enabled });
});
