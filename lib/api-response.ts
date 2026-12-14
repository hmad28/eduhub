// lib/api-response.ts
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { ApiErrorCode, ApiErrorResponse, ApiSuccess } from "@/types/eduhub";

const PRIVATE_NO_STORE = {
  "Cache-Control": "private, no-store",
} as const;

export function createRequestId(): string {
  return randomUUID();
}

export function apiOk<T>(
  data: T,
  options?: { status?: number; noStore?: boolean; headers?: Record<string, string> }
): NextResponse<ApiSuccess<T>> {
  const headers: Record<string, string> = {
    ...(options?.noStore === false ? {} : PRIVATE_NO_STORE),
    ...(options?.headers ?? {}),
  };
  return NextResponse.json({ data }, { status: options?.status ?? 200, headers });
}

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string,
  options?: {
    requestId?: string;
    fieldErrors?: Record<string, string[]>;
    headers?: Record<string, string>;
  }
): NextResponse<ApiErrorResponse> {
  const requestId = options?.requestId ?? createRequestId();
  return NextResponse.json(
    {
      error: {
        code,
        message,
        requestId,
        ...(options?.fieldErrors ? { fieldErrors: options.fieldErrors } : {}),
      },
    },
    {
      status,
      headers: {
        ...PRIVATE_NO_STORE,
        "X-Request-Id": requestId,
        ...(options?.headers ?? {}),
      },
    }
  );
}
