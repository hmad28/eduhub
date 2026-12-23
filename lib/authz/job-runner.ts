// lib/authz/job-runner.ts
// Autentikasi constant-time untuk POST /api/internal/jobs/run (H2).
import { createHash, timingSafeEqual } from "node:crypto";
import { AuthzError } from "./errors.ts";

export const MIN_JOB_RUNNER_SECRET_LEN = 16;

function sha256Buffer(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function extractJobRunnerToken(headers: Headers): string | null {
  const direct = headers.get("x-job-runner-secret")?.trim();
  if (direct) return direct;

  const authHeader = headers.get("authorization")?.trim();
  if (!authHeader) return null;

  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  return match?.[1]?.trim() || null;
}

/**
 * Verifies the scheduler secret in constant time using SHA-256 digests so mismatched
 * lengths never leak secret length or throw RangeError. Fails closed when unconfigured.
 */
export function verifyJobRunnerSecret(
  providedToken: string | null | undefined,
  expectedSecret: string | undefined = process.env.JOB_RUNNER_SECRET
): boolean {
  const expected = expectedSecret?.trim() ?? "";
  const provided = providedToken?.trim() ?? "";
  if (expected.length < MIN_JOB_RUNNER_SECRET_LEN || provided.length === 0) {
    return false;
  }
  return timingSafeEqual(sha256Buffer(provided), sha256Buffer(expected));
}

export function requireJobRunnerRequest(
  request: Request,
  expectedSecret: string | undefined = process.env.JOB_RUNNER_SECRET
): void {
  const token = extractJobRunnerToken(request.headers);
  if (!verifyJobRunnerSecret(token, expectedSecret)) {
    throw new AuthzError(
      401,
      "UNAUTHORIZED",
      "Akses runner job ditolak."
    );
  }
}
