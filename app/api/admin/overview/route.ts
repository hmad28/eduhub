// app/api/admin/overview/route.ts
import { z } from "zod";
import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { requireSuperadmin } from "@/lib/authz";
import { getAdminOverview } from "@/lib/traffic/overview";

const daysSchema = z.enum(["7", "30", "90"]).transform((value) => Number(value) as 7 | 30 | 90);

export const GET = withUser("admin.overview", async ({ request, userId }) => {
  await requireSuperadmin(userId);
  const days = daysSchema.parse(request.nextUrl.searchParams.get("days") ?? "30");
  return apiOk(await getAdminOverview(days));
});
