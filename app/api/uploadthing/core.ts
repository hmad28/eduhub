// app/api/uploadthing/core.ts
// FileRouter UploadThing EduHub: wajib login & rate-limit di server sebelum upload diizinkan.
import { eq } from "drizzle-orm";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { db, users } from "@/lib/db";
import { limitCaller } from "@/lib/rate-limit";
import { STORAGE_LIMITS } from "@/lib/storage/config";
import { deleteStoredFiles, isPrivateAclEnabled } from "@/lib/storage/uploadthing";

const f = createUploadthing();

async function requireUploadAuth(
  req: NextRequest,
  action: "mediaUpload" | "upload"
): Promise<{ userId: string }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    throw new UploadThingError({
      code: "FORBIDDEN",
      message: "Silakan login terlebih dahulu untuk mengunggah file.",
    });
  }

  const limited = await limitCaller(req, action, userId);
  if (limited) {
    throw new UploadThingError({
      code: "FILE_LIMIT_EXCEEDED",
      message: "Terlalu banyak unggahan. Coba lagi nanti.",
    });
  }

  return { userId };
}

export const ourFileRouter = {
  /** Avatar profil pengguna (PNG/JPEG/WEBP, maks 2MB); otomatis menghapus avatar lama di UploadThing. */
  avatarUploader: f({
    "image/png": { maxFileSize: "2MB", maxFileCount: 1 },
    "image/jpeg": { maxFileSize: "2MB", maxFileCount: 1 },
    "image/webp": { maxFileSize: "2MB", maxFileCount: 1 },
  })
    .middleware(async ({ req }) => requireUploadAuth(req, "mediaUpload"))
    .onUploadComplete(async ({ metadata, file }) => {
      try {
        const [existing] = await db
          .select({ imageKey: users.imageKey })
          .from(users)
          .where(eq(users.id, metadata.userId))
          .limit(1);

        await db
          .update(users)
          .set({
            image: file.ufsUrl,
            imageKey: file.key,
            updatedAt: new Date(),
          })
          .where(eq(users.id, metadata.userId));

        if (existing?.imageKey && existing.imageKey !== file.key) {
          deleteStoredFiles([existing.imageKey]).catch((err) => {
            console.error("Failed to delete previous avatar from UploadThing:", err);
          });
        }

        return { url: file.ufsUrl };
      } catch (err) {
        deleteStoredFiles([file.key]).catch(() => {});
        throw err;
      }
    }),

  /** Media gambar umum untuk kebutuhan UI/konten EduHub (PNG/JPEG/WEBP, maks 4MB). */
  generalMediaUploader: f({
    "image/png": { maxFileSize: "4MB", maxFileCount: 1 },
    "image/jpeg": { maxFileSize: "4MB", maxFileCount: 1 },
    "image/webp": { maxFileSize: "4MB", maxFileCount: 1 },
  })
    .middleware(async ({ req }) => requireUploadAuth(req, "mediaUpload"))
    .onUploadComplete(async ({ file }) => {
      return {
        url: file.ufsUrl,
        size: file.size,
        type: file.type,
      };
    }),

  /**
   * Unggahan dokumen materi belajar (PDF/DOCX/PPTX, maks 10MB).
   * Catatan: alur ekstraksi teks utama tetap memakai POST /api/upload agar magic-bytes & isi diekstrak sebelum simpan DB.
   */
  studyMaterialUploader: f(
    {
      "application/pdf": { maxFileSize: "16MB", maxFileCount: 1 },
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": {
        maxFileSize: "16MB",
        maxFileCount: 1,
      },
      "application/vnd.openxmlformats-officedocument.presentationml.presentation": {
        maxFileSize: "16MB",
        maxFileCount: 1,
      },
    },
    {
      awaitServerData: true,
    }
  )
    .middleware(async ({ req, files }) => {
      const authCtx = await requireUploadAuth(req, "upload");
      if (files.some((file) => file.size > STORAGE_LIMITS.maxMaterialBytes)) {
        throw new UploadThingError({
          code: "TOO_LARGE",
          message: "Ukuran file materi maksimal 10MB.",
        });
      }
      return {
        ...authCtx,
        privateAcl: isPrivateAclEnabled(),
      };
    })
    .onUploadComplete(async ({ file }) => {
      return {
        name: file.name,
        size: file.size,
        type: file.type,
      };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
