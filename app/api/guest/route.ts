import { apiOk } from "@/lib/api-response";
import { toErrorResponse } from "@/lib/api-route";
import { deleteGuest } from "@/lib/guest/data";
import { clearGuestCookie, readGuestId } from "@/lib/guest/session";

export const dynamic = "force-dynamic";

/** Hapus sesi coba beserta datanya. Boleh dipanggil tamu, atau pemilik akun yang bilang itu bukan miliknya. */
export async function DELETE() {
  try {
    const guestId = await readGuestId();
    if (guestId) await deleteGuest(guestId);
    await clearGuestCookie();
    return apiOk({ deleted: guestId !== null });
  } catch (error) {
    return toErrorResponse("Delete guest", error);
  }
}
