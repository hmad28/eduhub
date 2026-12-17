import JSZip from "jszip";
import { extractText, getDocumentProxy } from "unpdf";
import type { ExtractedMaterialResult, MaterialSegment } from "@/types/eduhub";

/** Text kept per material. Longer documents are cut, which is plenty for one exam. */
export const MAX_MATERIAL_CHARS = 40_000;
const MIN_MATERIAL_CHARS = 200;
const MAX_PDF_PAGES = 150;
const MAX_PPTX_SLIDES = 300;
// A 10MB upload can inflate far beyond that; refuse archives that expand past this.
const MAX_UNZIPPED_BYTES = 30 * 1024 * 1024;
const SEGMENT_SEPARATOR = "\n\n";

export class MaterialError extends Error {}

export type MaterialKind = "pdf" | "docx" | "pptx";

const MIME: Record<string, MaterialKind> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
};

/** The browser-reported type is only a hint, so the file signature is checked as well. */
export function detectKind(file: File, bytes: Uint8Array): MaterialKind {
  const kind = MIME[file.type];
  if (!kind) throw new MaterialError("Format file tidak didukung. Gunakan PDF, DOCX, atau PPTX.");

  const startsWith = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  const isPdf = startsWith([0x25, 0x50, 0x44, 0x46]); // %PDF
  const isZip = startsWith([0x50, 0x4b, 0x03, 0x04]); // PK..
  if ((kind === "pdf" && !isPdf) || (kind !== "pdf" && !isZip)) {
    throw new MaterialError("Isi file tidak sesuai dengan formatnya.");
  }
  return kind;
}

function decodeXml(s: string) {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => safeCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => safeCodePoint(Number(dec)))
    .replace(/&amp;/g, "&");
}

function safeCodePoint(code: number): string {
  return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
}

/** Removes control characters that would corrupt stored text, then normalizes whitespace. */
function cleanText(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    // Keep tab (0x09) and newline (0x0A); drop the rest of the C0 and C1 control ranges.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Pulls one line of text runs out of a WordprocessingML / DrawingML paragraph block. */
function xmlParagraphs(xml: string, run: string, paragraph: string): string[] {
  const runsPattern = new RegExp(`<${run}(?:\\s[^>]*)?>([^<]*)</${run}>`, "g");
  const blocks = xml.split(new RegExp(`</${paragraph}>`, "g"));
  const paragraphs: string[] = [];
  for (const block of blocks) {
    // Turn breaks/tabs into their own run nodes so the runsPattern below keeps them.
    const normalized = block
      .replace(/<(?:w:br|a:br)\s*\/>/g, `<${run}>\n</${run}>`)
      .replace(/<w:tab\s*\/>/g, `<${run}>\t</${run}>`);
    const joined = [...normalized.matchAll(runsPattern)].map((m) => decodeXml(m[1] ?? "")).join("");
    const cleaned = cleanText(joined);
    if (cleaned) paragraphs.push(cleaned);
  }
  return paragraphs;
}

interface ZipBudget {
  used: number;
}

/** Reads the declared uncompressed size without trusting it as the real boundary. */
function declaredSize(entry: JSZip.JSZipObject): number {
  const internal = entry as unknown as { _data?: { uncompressedSize?: number } };
  const size = internal._data?.uncompressedSize;
  return typeof size === "number" && Number.isFinite(size) ? size : 0;
}

async function openZip(bytes: Uint8Array): Promise<JSZip> {
  const zip = await JSZip.loadAsync(bytes);
  let declaredTotal = 0;
  zip.forEach((_path, entry) => {
    declaredTotal += declaredSize(entry);
  });
  if (declaredTotal > MAX_UNZIPPED_BYTES) throw new MaterialError("File terlalu besar setelah dibuka.");
  return zip;
}

/** Decompresses one entry while enforcing the real byte budget, not just the header size. */
async function readZipEntry(entry: JSZip.JSZipObject, budget: ZipBudget): Promise<string> {
  const declared = declaredSize(entry);
  if (declared > MAX_UNZIPPED_BYTES || budget.used + declared > MAX_UNZIPPED_BYTES) {
    throw new MaterialError("File terlalu besar setelah dibuka.");
  }

  return await new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;
    const stream = entry.nodeStream("nodebuffer") as NodeJS.ReadableStream & {
      destroy?: (error?: Error) => void;
    };

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };
    const failSize = () => {
      const error = new MaterialError("File terlalu besar setelah dibuka.");
      finish(() => {
        if (typeof stream.destroy === "function") stream.destroy();
        else (stream as unknown as { pause?: () => void }).pause?.();
        reject(error);
      });
    };

    stream.on("data", (chunk: Buffer | Uint8Array) => {
      if (settled) return;
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buffer.byteLength;
      if (budget.used + total > MAX_UNZIPPED_BYTES) {
        failSize();
        return;
      }
      chunks.push(buffer);
    });
    stream.on("error", (error: unknown) => {
      finish(() => {
        if (error instanceof MaterialError) reject(error);
        else reject(new MaterialError("File tidak bisa dibaca. Pastikan file tidak rusak atau diproteksi password."));
      });
    });
    stream.on("end", () => {
      finish(() => {
        budget.used += total;
        if (budget.used > MAX_UNZIPPED_BYTES) {
          reject(new MaterialError("File terlalu besar setelah dibuka."));
          return;
        }
        resolve(Buffer.concat(chunks, total).toString("utf-8"));
      });
    });
  });
}

interface RawSegment {
  id: string;
  label: string;
  text: string;
}

async function readDocx(bytes: Uint8Array): Promise<RawSegment[]> {
  const zip = await openZip(bytes);
  const doc = zip.file("word/document.xml");
  if (!doc) throw new MaterialError("File DOCX tidak valid.");
  const xml = await readZipEntry(doc, { used: 0 });
  return xmlParagraphs(xml, "w:t", "w:p").map((text, index) => ({
    id: `docx-p${index + 1}`,
    label: `Paragraf ${index + 1}`,
    text,
  }));
}

async function readPptx(bytes: Uint8Array): Promise<RawSegment[]> {
  const zip = await openZip(bytes);
  const slides = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
  if (slides.length === 0) throw new MaterialError("File PPTX tidak valid.");
  if (slides.length > MAX_PPTX_SLIDES) {
    throw new MaterialError(`PPTX maksimal ${MAX_PPTX_SLIDES} slide.`);
  }

  const budget: ZipBudget = { used: 0 };
  const segments: RawSegment[] = [];
  for (const name of slides) {
    const slide = zip.file(name);
    if (!slide) continue;
    const xml = await readZipEntry(slide, budget);
    const text = xmlParagraphs(xml, "a:t", "a:p").join("\n");
    if (text) {
      const number = Number(name.match(/\d+/)![0]);
      segments.push({ id: `pptx-s${number}`, label: `Slide ${number}`, text });
    }
  }
  return segments;
}

async function readPdf(bytes: Uint8Array): Promise<RawSegment[]> {
  const pdf = await getDocumentProxy(bytes);
  if (pdf.numPages > MAX_PDF_PAGES) {
    throw new MaterialError(`PDF maksimal ${MAX_PDF_PAGES} halaman.`);
  }
  const { text } = await extractText(pdf, { mergePages: false });
  const pages = Array.isArray(text) ? text : [text];
  const segments: RawSegment[] = [];
  pages.forEach((page, index) => {
    const cleaned = cleanText(page);
    if (cleaned) segments.push({ id: `pdf-p${index + 1}`, label: `Halaman ${index + 1}`, text: cleaned });
  });
  return segments;
}

/** Joins source segments, records their offsets, then applies an honest character cap. */
function buildMaterialResult(rawSegments: RawSegment[]): ExtractedMaterialResult {
  const segments: MaterialSegment[] = [];
  let fullText = "";
  for (const part of rawSegments) {
    if (!part.text) continue;
    if (fullText.length > 0) fullText += SEGMENT_SEPARATOR;
    const charStart = fullText.length;
    fullText += part.text;
    const charEnd = fullText.length;
    segments.push({ id: part.id, label: part.label, text: part.text, charStart, charEnd });
  }

  const totalChars = fullText.length;
  const usedChars = Math.min(totalChars, MAX_MATERIAL_CHARS);
  const truncated = totalChars > usedChars;
  if (!truncated) {
    return { text: fullText, segments, totalChars, usedChars, truncated };
  }

  const text = fullText.slice(0, usedChars);
  const usedSegments: MaterialSegment[] = segments
    .filter((segment) => segment.charStart < usedChars)
    .map((segment) => {
      const charEnd = Math.min(segment.charEnd, usedChars);
      return {
        ...segment,
        text: segment.text.slice(0, charEnd - segment.charStart),
        charEnd,
      };
    });

  return { text, segments: usedSegments, totalChars, usedChars, truncated };
}

/**
 * Extracts text with per-page / per-slide / per-paragraph segments and honest truncation metadata.
 * The original file is never kept; callers persist only the returned text and segments.
 */
export async function extractMaterialSegments(file: File): Promise<ExtractedMaterialResult> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = detectKind(file, bytes);

  let rawSegments: RawSegment[];
  try {
    rawSegments = kind === "pdf" ? await readPdf(bytes) : kind === "docx" ? await readDocx(bytes) : await readPptx(bytes);
  } catch (error) {
    if (error instanceof MaterialError) throw error;
    console.error("Material extraction failed:", error);
    throw new MaterialError("File tidak bisa dibaca. Pastikan file tidak rusak atau diproteksi password.");
  }

  const result = buildMaterialResult(rawSegments);
  if (result.totalChars < MIN_MATERIAL_CHARS) {
    throw new MaterialError(
      "Teks di file terlalu sedikit. File hasil scan (berupa gambar) belum didukung."
    );
  }
  return result;
}

/** Backward-compatible text-only extraction used by the classic UjianKu upload route. */
export async function extractMaterialText(file: File): Promise<string> {
  return (await extractMaterialSegments(file)).text;
}

/** Splits text into `count` roughly equal parts, preferring paragraph boundaries. */
export function splitMaterial(text: string, count: number): string[] {
  if (count <= 1) return [text];
  const target = Math.ceil(text.length / count);
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < count && start < text.length; i++) {
    let end = i === count - 1 ? text.length : Math.min(text.length, start + target);
    if (end < text.length) {
      const nl = text.indexOf("\n", end);
      if (nl !== -1 && nl - end < target * 0.3) end = nl;
    }
    parts.push(text.slice(start, end).trim());
    start = end;
  }
  return parts.filter(Boolean);
}

/** A compact view of the whole text: its start, middle and end. */
export function sampleMaterial(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const slice = Math.floor(maxChars / 3);
  const mid = Math.floor((text.length - slice) / 2);
  return [text.slice(0, slice), text.slice(mid, mid + slice), text.slice(-slice)].join("\n[...]\n");
}
