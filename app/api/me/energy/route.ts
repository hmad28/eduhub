import { apiOk } from "@/lib/api-response";
import { withLearner } from "@/lib/api-route";
import { getEnergy } from "@/lib/energy";

export const dynamic = "force-dynamic";

export const GET = withLearner("Get energy", async ({ userId, isGuest }) => apiOk(await getEnergy({ userId, isGuest })));
