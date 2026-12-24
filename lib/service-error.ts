// lib/service-error.ts
import type { ApiErrorCode } from "../types/eduhub.ts";

/** Kegagalan bisnis yang aman ditampilkan ke pengguna. */
export class ServiceError extends Error {
  readonly status: 400 | 403 | 404 | 409 | 422 | 429 | 503;
  readonly code: ApiErrorCode;

  constructor(status: ServiceError["status"], code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ServiceError";
    this.status = status;
    this.code = code;
  }
}
