import { eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db, userPreferences } from "@/lib/db";
import { apiError, apiOk } from "@/lib/api-response";
import { isValidIanaTimezone, DEFAULT_TIMEZONE } from "@/lib/progression/rewards";
import type { UserPreferencesDTO } from "@/types/eduhub";

export const dynamic = "force-dynamic";

const patchSchema = z
  .object({
    locale: z.enum(["id", "en"]).optional(),
    timezone: z
      .string()
      .trim()
      .min(1)
      .max(64)
      .refine((v) => isValidIanaTimezone(v), { message: "Timezone IANA tidak valid." })
      .optional(),
    reducedMotion: z.boolean().optional(),
    soundEnabled: z.boolean().optional(),
  })
  .strict();

const DEFAULT_PREFS: UserPreferencesDTO = {
  locale: "id",
  timezone: DEFAULT_TIMEZONE,
  reducedMotion: false,
  soundEnabled: false,
};

function fieldErrorsFrom(error: z.ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "body";
    fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
  }
  return fieldErrors;
}

function toDto(row: {
  locale: string;
  timezone: string;
  reducedMotion: boolean;
  soundEnabled: boolean;
}): UserPreferencesDTO {
  return {
    locale: row.locale === "en" ? "en" : "id",
    timezone: isValidIanaTimezone(row.timezone) ? row.timezone : DEFAULT_TIMEZONE,
    reducedMotion: Boolean(row.reducedMotion),
    soundEnabled: Boolean(row.soundEnabled),
  };
}

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return apiError(401, "UNAUTHORIZED", "Silakan login untuk melihat preferensi.");

  try {
    const rows = await db
      .select({
        locale: userPreferences.locale,
        timezone: userPreferences.timezone,
        reducedMotion: userPreferences.reducedMotion,
        soundEnabled: userPreferences.soundEnabled,
      })
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1);

    const row = rows[0];
    return apiOk(row ? toDto(row) : DEFAULT_PREFS);
  } catch (error) {
    console.error("Get preferences failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Gagal mengambil preferensi.");
  }
}

export async function PATCH(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return apiError(401, "UNAUTHORIZED", "Silakan login untuk mengubah preferensi.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError(400, "INVALID_INPUT", "Body JSON tidak valid.");
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "INVALID_INPUT", "Data preferensi tidak valid.", {
      fieldErrors: fieldErrorsFrom(parsed.error),
    });
  }
  if (Object.keys(parsed.data).length === 0) {
    return apiError(400, "INVALID_INPUT", "Tidak ada perubahan preferensi yang dikirim.");
  }

  try {
    const now = new Date();
    const insertValues = {
      userId,
      locale: parsed.data.locale ?? DEFAULT_PREFS.locale,
      timezone: parsed.data.timezone ?? DEFAULT_PREFS.timezone,
      reducedMotion: parsed.data.reducedMotion ?? DEFAULT_PREFS.reducedMotion,
      soundEnabled: parsed.data.soundEnabled ?? DEFAULT_PREFS.soundEnabled,
      updatedAt: now,
    };

    const updateSet: Partial<typeof insertValues> = { updatedAt: now };
    if (parsed.data.locale !== undefined) updateSet.locale = parsed.data.locale;
    if (parsed.data.timezone !== undefined) updateSet.timezone = parsed.data.timezone;
    if (parsed.data.reducedMotion !== undefined) updateSet.reducedMotion = parsed.data.reducedMotion;
    if (parsed.data.soundEnabled !== undefined) updateSet.soundEnabled = parsed.data.soundEnabled;

    const [row] = await db
      .insert(userPreferences)
      .values(insertValues)
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: updateSet,
      })
      .returning({
        locale: userPreferences.locale,
        timezone: userPreferences.timezone,
        reducedMotion: userPreferences.reducedMotion,
        soundEnabled: userPreferences.soundEnabled,
      });

    return apiOk(toDto(row));
  } catch (error) {
    console.error("Patch preferences failed:", error);
    return apiError(500, "INTERNAL_ERROR", "Gagal menyimpan preferensi.");
  }
}
