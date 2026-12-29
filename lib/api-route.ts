// lib/api-route.ts
// Pembungkus rute EduHub: sesi login, validasi Zod, dan pemetaan error ke amplop standar.
import type { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api-response";
import { AuthzError, authzErrorResponse, requireSessionUser } from "@/lib/authz";
import { requireLearner } from "@/lib/guest/session";
import { ServiceError } from "@/lib/service-error";

export const requestIdSchema = z.string().trim().min(8).max(100);
export const uuidSchema = z.uuid();

interface RouteContext<P> {
  request: NextRequest;
  userId: string;
  params: P;
}

export function withUser<P = Record<string, never>>(
  label: string,
  handler: (ctx: RouteContext<P>) => Promise<NextResponse>
) {
  return async (request: NextRequest, segment: { params: Promise<P> }): Promise<NextResponse> => {
    try {
      const { userId } = await requireSessionUser();
      return await handler({ request, userId, params: await segment.params });
    } catch (error) {
      return toErrorResponse(label, error);
    }
  };
}

/** Untuk fitur belajar yang boleh dicoba tanpa akun. Rute lain tetap memakai withUser(). */
export function withLearner<P = Record<string, never>>(
  label: string,
  handler: (ctx: RouteContext<P> & { isGuest: boolean }) => Promise<NextResponse>
) {
  return async (request: NextRequest, segment: { params: Promise<P> }): Promise<NextResponse> => {
    try {
      return await handler({ request, ...(await requireLearner()), params: await segment.params });
    } catch (error) {
      return toErrorResponse(label, error);
    }
  };
}

export function toErrorResponse(label: string, error: unknown): NextResponse {
  if (error instanceof AuthzError) return authzErrorResponse(error);
  if (error instanceof ServiceError) return apiError(error.status, error.code, error.message);
  if (error instanceof z.ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of error.issues) {
      const key = issue.path.length > 0 ? issue.path.join(".") : "body";
      fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
    }
    return apiError(400, "INVALID_INPUT", "Data yang dikirim belum sesuai.", { fieldErrors });
  }
  console.error(`${label} failed:`, error instanceof Error ? error.message : "unknown error");
  return apiError(500, "INTERNAL_ERROR", "Ada gangguan di server. Coba lagi sebentar lagi.");
}

export async function readBody<T>(request: NextRequest, schema: z.ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ServiceError(400, "INVALID_INPUT", "Body JSON tidak valid.");
  }
  return schema.parse(body);
}
