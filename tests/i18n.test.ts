import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import ts from "typescript";
import { en } from "../lib/i18n/en.ts";
import { createTranslate, resolveLocale } from "../lib/i18n/translate.ts";

const OPTIONAL = new Set(["level", "levelOf", "educationLevel", "jenjang"]);
const variablesOf = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]);

function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** Semua teks pada t("…"), msg("…"), dan pesan galat yang dikirim server ke layar. */
function collectKeys(): Map<string, string> {
  const keys = new Map<string, string>();
  for (const path of ["app", "components", "hooks", "lib"].flatMap(sources)) {
    const file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const add = (node: ts.Node | undefined) => {
      if (!node) return;
      if (ts.isStringLiteralLike(node)) keys.set(node.text, path);
      else if (ts.isConditionalExpression(node)) {
        add(node.whenTrue);
        add(node.whenFalse);
      }
    };
    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        const name = node.expression.text;
        if (name === "t" || name === "msg" || name === "clientT") add(node.arguments[0]);
        if (name === "apiError") add(node.arguments[2]);
      }
      if (ts.isNewExpression(node) && node.expression.getText() === "ServiceError") add(node.arguments?.[2]);
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  return keys;
}

test("setiap teks antarmuka punya terjemahan Inggris", () => {
  const missing = [...collectKeys()].filter(([key]) => !(key in en)).map(([key, path]) => `${path}: ${key}`);
  assert.deepEqual(missing, []);
});

test("terjemahan memakai variabel yang sama", () => {
  for (const [key, text] of Object.entries(en)) {
    const expected = variablesOf(key).filter((name) => !OPTIONAL.has(name)).sort();
    assert.deepEqual(variablesOf(text).sort(), expected, key);
  }
});

test("menerjemahkan teks, variabel, dan pesan server yang memuat angka", () => {
  const t = createTranslate(en);
  assert.equal(t("Coba lagi"), "Try again");
  assert.equal(t("Pos {index}", { index: 3 }), "Stop 3");
  assert.equal(t("Pesannya kepanjangan. Maksimal 500 karakter."), "The message is too long. The limit is 500 characters.");
  assert.equal(t("Teks yang belum dikenal"), "Teks yang belum dikenal");
  assert.equal(createTranslate(null)("Pos {index}", { index: 3 }), "Pos 3");
});

test("bahasa mengikuti pilihan tersimpan, lalu bahasa browser", () => {
  assert.equal(resolveLocale("en", "id-ID"), "en");
  assert.equal(resolveLocale("id", "en-US"), "id");
  assert.equal(resolveLocale(undefined, "id-ID,id;q=0.9,en;q=0.8"), "id");
  assert.equal(resolveLocale(undefined, "en-US,en;q=0.9"), "en");
  assert.equal(resolveLocale("ngawur", "ja"), "en");
  assert.equal(resolveLocale(undefined, null), "id");
});
