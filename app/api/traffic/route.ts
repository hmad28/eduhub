// app/api/traffic/route.ts
// Penghitung kunjungan tanpa cookie. Selalu menjawab 204 supaya tidak mengganggu halaman.
import type { NextRequest } from "next/server";
import { z } from "zod";
import { clientIp } from "@/lib/rate-limit";
import { recordVisit } from "@/lib/traffic/record";
import { isBot } from "@/lib/traffic/rules";

const bodySchema = z
  .object({ path: z.string().startsWith("/").max(300), referrer: z.string().max(500).nullable() })
  .strict();

const done = () => new Response(null, { status: 204 });

export async function POST(request: NextRequest) {
  const userAgent = request.headers.get("user-agent") ?? "";
  const secret = process.env.AUTH_SECRET;
  if (!secret || isBot(userAgent) || request.headers.get("sec-fetch-site") !== "same-origin") return done();
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success || /^\/admin(\/|$)/.test(body.data.path)) return done();
  try {
    await recordVisit({ ...body.data, ip: clientIp(request), userAgent, host: request.nextUrl.host, secret });
  } catch (error) {
    console.error("traffic failed:", error instanceof Error ? error.message : "unknown error");
  }
  return done();
}
