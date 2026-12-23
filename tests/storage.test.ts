import test from "node:test";
import assert from "node:assert/strict";
import {
  STORAGE_LIMITS,
  clampSignedUrlTtl,
  isUploadThingConfigured,
  isValidStorageKey,
  normalizeStorageKeys,
  sanitizeUploadFileName,
} from "../lib/storage/config.ts";

test("isValidStorageKey accepts UploadThing-like keys and rejects traversal/empty values", () => {
  assert.equal(isValidStorageKey("abc12345_materi-ipa.pdf"), true);
  assert.equal(isValidStorageKey("f3e2a1b4-99c0-4a12-8b33-9a88212f1a22.png"), true);
  assert.equal(isValidStorageKey("../secret.pdf"), false);
  assert.equal(isValidStorageKey("dir/file.pdf"), false);
  assert.equal(isValidStorageKey("short"), false);
  assert.equal(isValidStorageKey(""), false);
  assert.equal(isValidStorageKey(null), false);
});

test("normalizeStorageKeys deduplicates and drops invalid/null keys", () => {
  assert.deepEqual(
    normalizeStorageKeys([null, undefined, "", "bad", "valid_key_001.pdf", "valid_key_001.pdf", "valid_key_002.png"]),
    ["valid_key_001.pdf", "valid_key_002.png"]
  );
});

test("sanitizeUploadFileName strips path separators and control characters", () => {
  assert.equal(sanitizeUploadFileName("..\\..\\bab1\r\nipa.pdf"), ".._.._bab1_ipa.pdf");
  assert.equal(sanitizeUploadFileName("   "), "file");
  assert.equal(sanitizeUploadFileName("a".repeat(200), 50).length, 50);
});

test("clampSignedUrlTtl bounds signed URL lifetimes safely", () => {
  assert.equal(clampSignedUrlTtl(undefined), STORAGE_LIMITS.defaultSignedUrlTtlSec);
  assert.equal(clampSignedUrlTtl(5), 30);
  assert.equal(clampSignedUrlTtl(999999), STORAGE_LIMITS.maxSignedUrlTtlSec);
  assert.equal(clampSignedUrlTtl(600.9), 600);
});

test("isUploadThingConfigured detects non-empty UPLOADTHING_TOKEN only", () => {
  assert.equal(isUploadThingConfigured({}), false);
  assert.equal(isUploadThingConfigured({ UPLOADTHING_TOKEN: "   " }), false);
  assert.equal(isUploadThingConfigured({ UPLOADTHING_TOKEN: "tok_test" }), true);
});
