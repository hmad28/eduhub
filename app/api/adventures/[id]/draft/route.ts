import { apiOk } from "@/lib/api-response";
import { readBody, uuidSchema, withLearner, withUser } from "@/lib/api-route";
import { getDraft, patchDraft, patchDraftSchema } from "@/lib/adventure/draft";

export const dynamic = "force-dynamic";

export const GET = withLearner<{ id: string }>("Get draft", async ({ request, userId, params }) => {
  const versionId = uuidSchema.optional().parse(request.nextUrl.searchParams.get("versionId") ?? undefined);
  return apiOk(await getDraft(userId, params.id, versionId));
});

export const PATCH = withUser<{ id: string }>("Patch draft", async ({ request, userId, params }) =>
  apiOk(await patchDraft(userId, params.id, await readBody(request, patchDraftSchema)))
);
