// lib/authz/errors.ts
import type { ApiErrorCode } from "../../types/eduhub.ts";

export class AuthzError extends Error {
  readonly status: 401 | 403 | 404;
  readonly code: Extract<ApiErrorCode, "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND">;

  constructor(
    status: 401 | 403 | 404,
    code: Extract<ApiErrorCode, "UNAUTHORIZED" | "FORBIDDEN" | "NOT_FOUND">,
    message: string
  ) {
    super(message);
    this.name = "AuthzError";
    this.status = status;
    this.code = code;
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_RE.test(value);
}

/**
 * Only permits same-origin relative paths so login redirects cannot become open redirects.
 */
export function safeInternalRedirectPath(
  candidate: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!candidate || typeof candidate !== "string") return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  if (trimmed.includes("\\") || /[\u0000-\u001f\u007f]/.test(trimmed)) return fallback;
  return trimmed;
}
