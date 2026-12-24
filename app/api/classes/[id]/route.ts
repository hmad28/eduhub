import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { getClassroomDetail } from "@/lib/classroom/service";

export const dynamic = "force-dynamic";

export const GET = withUser<{ id: string }>("Get class", async ({ userId, params }) =>
  apiOk(await getClassroomDetail(userId, params.id))
);
