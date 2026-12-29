import { randomUUID } from "node:crypto";
import { apiOk } from "@/lib/api-response";
import { withUser } from "@/lib/api-route";
import { claimGuest } from "@/lib/guest/data";
import { clearGuestCookie, readGuestId } from "@/lib/guest/session";

export const dynamic = "force-dynamic";

/** Pindahkan hasil mode coba di browser ini ke akun yang sedang masuk. */
export const POST = withUser("Claim guest", async ({ userId }) => {
  const guestId = await readGuestId();
  const claimed = guestId ? await claimGuest(guestId, userId, randomUUID()) : false;
  await clearGuestCookie();
  return apiOk({ claimed });
});
