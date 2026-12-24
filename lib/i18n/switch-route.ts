// lib/i18n/switch-route.ts
// Tautan yang bisa dibagikan: /en dan /id membuka EduHub langsung dalam bahasanya.
import type { SupportedLocale } from "@/types/eduhub";
import { LOCALE_COOKIE } from "./translate";

export function switchLocale(locale: SupportedLocale): Response {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return new Response(null, {
    status: 307,
    headers: { Location: "/", "Set-Cookie": `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}` },
  });
}
