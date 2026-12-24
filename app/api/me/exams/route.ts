import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { getExamHistory } from "@/lib/exam/history";

export const GET = withUser("Get exam history", async ({ userId }) => apiOk(await getExamHistory(userId)));
