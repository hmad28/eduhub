import assert from "node:assert/strict";
import { test } from "node:test";
import JSZip from "jszip";
import {
  MAX_MATERIAL_CHARS,
  MaterialError,
  detectKind,
  extractMaterialSegments,
} from "../lib/exam/material.ts";

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const PPTX_MIME = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const DOCX_XML_NS =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const DOCX_PREFIX =
  `<?xml version="1.0" encoding="UTF-8"?><w:document ${DOCX_XML_NS}><w:body>`;
const DOCX_SUFFIX = "</w:body></w:document>";
const MAX_UNZIPPED_BYTES = 30 * 1024 * 1024;

function fileFromBytes(bytes: Uint8Array, name: string, type: string): File {
  // Copy into a plain ArrayBuffer so the value is a valid BlobPart under strict TS lib types.
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new File([copy.buffer], name, { type });
}

async function makeZipFile(files: Record<string, string>, name: string, type: string): Promise<File> {
  const zip = new JSZip();
  for (const [path, content] of Object.entries(files)) zip.file(path, content);
  const bytes = await zip.generateAsync({ type: "uint8array" });
  return fileFromBytes(bytes, name, type);
}

function docxBody(paragraphs: string[]): string {
  const body = paragraphs
    .map((paragraph) => `<w:p><w:r><w:t xml:space="preserve">${paragraph}</w:t></w:r></w:p>`)
    .join("");
  return `${DOCX_PREFIX}${body}${DOCX_SUFFIX}`;
}

function makeDocx(paragraphs: string[]): Promise<File> {
  return makeZipFile({ "word/document.xml": docxBody(paragraphs) }, "materi.docx", DOCX_MIME);
}

function slideXml(text: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?><p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`;
}

async function makeOversizedDocx(): Promise<File> {
  const zip = new JSZip();
  // Store without compression so the actual decompressed byte count crosses the limit.
  zip.file("word/document.xml", "A".repeat(MAX_UNZIPPED_BYTES + 1024), { compression: "STORE" });
  const bytes = await zip.generateAsync({ type: "uint8array", compression: "STORE" });
  return fileFromBytes(bytes, "bom.docx", DOCX_MIME);
}

const longParagraph = (index: number) =>
  `Paragraf ${index} menjelaskan proses fotosintesis pada tumbuhan hijau beserta contohnya.`;

test("extracts paragraphs and reports honest offset metadata", async () => {
  const paragraphs = Array.from({ length: 8 }, (_, i) => longParagraph(i));
  const result = await extractMaterialSegments(await makeDocx(paragraphs));

  assert.equal(result.truncated, false);
  assert.equal(result.totalChars, result.text.length);
  assert.equal(result.usedChars, result.text.length);
  assert.equal(result.segments.length, paragraphs.length);
  assert.equal(result.segments[0]?.label, "Paragraf 1");

  for (const segment of result.segments) {
    assert.equal(result.text.slice(segment.charStart, segment.charEnd), segment.text);
  }
});

test("keeps text from runs carrying an xml:space attribute", async () => {
  const body = Array.from(
    { length: 12 },
    (_, i) => `<w:p><w:r><w:t xml:space="preserve">Poin ${i} ATRIBUT-XML-SPASI ${"x".repeat(30)}</w:t></w:r></w:p>`
  ).join("");
  const file = await makeZipFile(
    { "word/document.xml": `${DOCX_PREFIX}${body}${DOCX_SUFFIX}` },
    "materi.docx",
    DOCX_MIME
  );

  const result = await extractMaterialSegments(file);
  assert.ok(result.text.includes("ATRIBUT-XML-SPASI"));
  assert.equal(result.segments.length, 12);
});

test("keeps line breaks and tabs from WordprocessingML markers", async () => {
  const filler = " materi fotosintesis untuk pengujian pemisah baris dan tab";
  const xml = `<?xml version="1.0" encoding="UTF-8"?><w:document ${DOCX_XML_NS}><w:body><w:p><w:r><w:t>Baris pertama${filler}</w:t></w:r><w:br/><w:r><w:t>Baris kedua${filler}</w:t></w:r><w:r><w:tab/></w:r><w:r><w:t>setelah-tab${filler}</w:t></w:r></w:p></w:body></w:document>`;
  const file = await makeZipFile({ "word/document.xml": xml }, "break.docx", DOCX_MIME);

  const result = await extractMaterialSegments(file);
  const text = result.segments[0]?.text ?? "";
  assert.ok(text.includes(`Baris pertama${filler}\nBaris kedua${filler}`));
  assert.ok(text.includes(`Baris kedua${filler} setelah-tab${filler}`));
  assert.ok(!text.includes("pertamaBaris"));
  assert.ok(!text.includes("keduasetelah-tab"));
});

test("removes C0 and C1 control characters from extracted text", async () => {
  const dirty = `Bersih\u0000\u0007\u0085 teks ${"z".repeat(220)}`;
  const file = await makeDocx([dirty]);
  const result = await extractMaterialSegments(file);

  assert.ok(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/.test(result.text));
  assert.ok(result.text.includes("Bersih teks"));
});

test("returns one segment per PPTX slide", async () => {
  const files = {
    "ppt/slides/slide1.xml": slideXml(
      `Slide satu membahas ekosistem darat dan rantai makanan ${"a".repeat(120)}`
    ),
    "ppt/slides/slide2.xml": slideXml(
      `Slide dua membahas ekosistem air dan jaring-jaring makanan ${"b".repeat(120)}`
    ),
  };
  const result = await extractMaterialSegments(await makeZipFile(files, "materi.pptx", PPTX_MIME));

  assert.equal(result.segments.length, 2);
  assert.deepEqual(
    result.segments.map((segment) => segment.label),
    ["Slide 1", "Slide 2"]
  );
  assert.ok(result.text.includes("Slide satu"));
  assert.ok(result.text.includes("Slide dua"));
});

test("caps long documents at MAX_MATERIAL_CHARS and marks them truncated", async () => {
  const paragraphs = Array.from({ length: 500 }, (_, i) => `Paragraf ${i} ${"a".repeat(100)}`);
  const result = await extractMaterialSegments(await makeDocx(paragraphs));

  assert.equal(result.truncated, true);
  assert.equal(result.usedChars, MAX_MATERIAL_CHARS);
  assert.equal(result.text.length, MAX_MATERIAL_CHARS);
  assert.ok(result.totalChars > MAX_MATERIAL_CHARS);

  for (const segment of result.segments) {
    assert.ok(segment.charEnd <= MAX_MATERIAL_CHARS);
    assert.equal(result.text.slice(segment.charStart, segment.charEnd), segment.text);
  }
});

test("rejects a short document instead of pretending it is usable", async () => {
  await assert.rejects(
    () => makeDocx(["pendek"]).then((file) => extractMaterialSegments(file)),
    (error: unknown) => error instanceof MaterialError && /terlalu sedikit/.test(error.message)
  );
});

test("rejects a DOCX without word/document.xml", async () => {
  const file = await makeZipFile({ "word/styles.xml": "<styles/>" }, "kosong.docx", DOCX_MIME);
  await assert.rejects(
    () => extractMaterialSegments(file),
    (error: unknown) => error instanceof MaterialError && /tidak valid/.test(error.message)
  );
});

test("rejects an archive whose decompressed content exceeds the limit", async () => {
  const file = await makeOversizedDocx();
  await assert.rejects(
    () => extractMaterialSegments(file),
    (error: unknown) => error instanceof MaterialError && /terlalu besar setelah dibuka/.test(error.message)
  );
});

test("wraps a corrupt archive as a MaterialError", async () => {
  const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00, 0x00, 0x00]);
  const file = new File([bytes], "rusak.docx", { type: DOCX_MIME });
  await assert.rejects(() => extractMaterialSegments(file), MaterialError);
});

test("rejects a mismatched signature and unsupported types", async () => {
  const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
  const mismatched = new File([pdfHeader], "salah.docx", { type: DOCX_MIME });
  await assert.rejects(
    () => extractMaterialSegments(mismatched),
    (error: unknown) => error instanceof MaterialError && /tidak sesuai/.test(error.message)
  );

  const textFile = new File([new Uint8Array([1, 2, 3])], "catatan.txt", { type: "text/plain" });
  await assert.rejects(
    () => extractMaterialSegments(textFile),
    (error: unknown) => error instanceof MaterialError && /tidak didukung/.test(error.message)
  );
});

test("detects the material kind from both MIME type and signature", async () => {
  const docxBytes = await new JSZip().file("word/document.xml", docxBody([longParagraph(1)])).generateAsync({
    type: "uint8array",
  });
  const file = fileFromBytes(docxBytes, "materi.docx", DOCX_MIME);
  assert.equal(detectKind(file, new Uint8Array(docxBytes)), "docx");
});
