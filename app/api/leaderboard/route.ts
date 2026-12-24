import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { uuidSchema, withUser } from "@/lib/api-route";
import { getLeaderboard } from "@/lib/progression/leaderboard";

export const dynamic = "force-dynamic";

const querySchema = z
  .object({ scope: z.enum(["class", "grade", "all"]).default("all"), classroomId: uuidSchema.optional() })
  .strict();

export const GET = withUser("Get leaderboard", async ({ request, userId }) => {
  const { scope, classroomId } = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
  return apiOk(await getLeaderboard(userId, scope, classroomId));
});
