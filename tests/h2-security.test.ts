import test from "node:test";
import assert from "node:assert/strict";
import {
  getGenerationQuotas,
  getJobRunnerConfig,
  isGenerationEnabled,
  isTeacherModeEnabled,
} from "../lib/feature-flags.ts";
import { AuthzError } from "../lib/authz/errors.ts";
import {
  extractJobRunnerToken,
  requireJobRunnerRequest,
  verifyJobRunnerSecret,
} from "../lib/authz/job-runner.ts";

const VALID_SECRET = "runner-secret-0123456789abcdef";

test("feature flags default enabled and honor explicit disable values", () => {
  assert.equal(isGenerationEnabled({}), true);
  assert.equal(isGenerationEnabled({ EDUHUB_GENERATION_ENABLED: "false" }), false);
  assert.equal(isGenerationEnabled({ EDUHUB_GENERATION_ENABLED: "0" }), false);
  assert.equal(isGenerationEnabled({ EDUHUB_GENERATION_ENABLED: "TRUE" }), true);
  assert.equal(isGenerationEnabled({ EDUHUB_GENERATION_ENABLED: "garbage" }), true);

  assert.equal(isTeacherModeEnabled({}), true);
  assert.equal(isTeacherModeEnabled({ EDUHUB_TEACHER_MODE_ENABLED: "false" }), false);
  assert.equal(isTeacherModeEnabled({ EDUHUB_TEACHER_MODE_ENABLED: "no" }), false);
});

test("generation quotas and job runner config clamp out-of-range and invalid values", () => {
  assert.deepEqual(getGenerationQuotas({}), { maxPerUserDay: 5, maxGlobalDay: 100, maxPerGuestDay: 2, maxGuestDay: 30 });
  assert.deepEqual(
    getGenerationQuotas({
      EDUHUB_GEN_MAX_PER_USER_DAY: "0",
      EDUHUB_GEN_MAX_GLOBAL_DAY: "999999",
    }),
    { maxPerUserDay: 1, maxGlobalDay: 10_000, maxPerGuestDay: 2, maxGuestDay: 30 }
  );
  assert.deepEqual(
    getGenerationQuotas({
      EDUHUB_GEN_MAX_PER_USER_DAY: "abc",
      EDUHUB_GEN_MAX_GLOBAL_DAY: "12.5",
    }),
    { maxPerUserDay: 5, maxGlobalDay: 100, maxPerGuestDay: 2, maxGuestDay: 30 }
  );
  assert.deepEqual(getJobRunnerConfig({}), {
    maxBatchSize: 3,
    leaseDurationSec: 90,
    maxAttempts: 3,
  });
});

test("verifyJobRunnerSecret fails closed when unconfigured or too short", () => {
  assert.equal(verifyJobRunnerSecret(VALID_SECRET, undefined), false);
  assert.equal(verifyJobRunnerSecret(VALID_SECRET, ""), false);
  assert.equal(verifyJobRunnerSecret("short-secret", "short-secret"), false);
  assert.equal(verifyJobRunnerSecret("", VALID_SECRET), false);
  assert.equal(verifyJobRunnerSecret("wrong-secret-length", VALID_SECRET), false);
  assert.equal(verifyJobRunnerSecret(VALID_SECRET, VALID_SECRET), true);
});

test("extractJobRunnerToken and requireJobRunnerRequest accept header or Bearer token only", () => {
  const viaHeader = new Headers({ "x-job-runner-secret": VALID_SECRET });
  assert.equal(extractJobRunnerToken(viaHeader), VALID_SECRET);

  const viaBearer = new Headers({ authorization: `Bearer ${VALID_SECRET}` });
  assert.equal(extractJobRunnerToken(viaBearer), VALID_SECRET);

  const viaBasic = new Headers({ authorization: `Basic ${VALID_SECRET}` });
  assert.equal(extractJobRunnerToken(viaBasic), null);

  assert.doesNotThrow(() =>
    requireJobRunnerRequest(
      new Request("https://example.test/api/internal/jobs/run", { headers: viaHeader }),
      VALID_SECRET
    )
  );
  assert.throws(
    () =>
      requireJobRunnerRequest(
        new Request("https://example.test/api/internal/jobs/run", { headers: viaBasic }),
        VALID_SECRET
      ),
    (err: unknown) => err instanceof AuthzError && err.status === 401 && err.code === "UNAUTHORIZED"
  );
});
