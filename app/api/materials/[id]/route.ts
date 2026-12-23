import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { db, materials } from "@/lib/db";
import { apiError, apiOk } from "@/lib/api-response";
import { limitCaller } from "@/lib/rate-limit";
import { deleteStoredFiles } from "@/lib/storage/uploadthing";

export const dynamic = "force-dynamic";

const idSchema = z.string().uuid();

/** Deletes one material, but only when the signed-in user owns it. */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return apiError(401, "UNAUTHORIZED", "Silakan login untuk menghapus materi.");
  }

  const limited = await limitCaller(request, "materialsWrite", userId);
  if (limited) return limited;

  const { id } = await params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) {
    return apiError(400, "INVALID_INPUT", "ID materi tidak valid.", {
      fieldErrors: { id: ["ID materi harus berupa UUID yang valid."] },
    });
  }

  try {
    // Ownership is part of the delete predicate, so another user's id simply matches no row.
    const [deleted] = await db
      .delete(materials)
      .where(and(eq(materials.id, parsed.data), eq(materials.userId, userId)))
      .returning({ id: materials.id, storageKey: materials.storageKey });

    if (!deleted) {
      return apiError(404, "NOT_FOUND", "Materi tidak ditemukan.");
    }

    if (deleted.storageKey) {
      try {
        await deleteStoredFiles([deleted.storageKey]);
      } catch (error) {
        console.error("Delete material storage cleanup failed:", error);
      }
    }

    return apiOk({ id: deleted.id });
  } catch (error) {
    console.error("Delete material failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Gagal menghapus materi. Coba lagi.");
  }
}
