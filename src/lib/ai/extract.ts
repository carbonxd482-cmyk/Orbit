/**
 * Server-side document extraction for /api/upload.
 *
 * - txt/md/csv/eml  → read as UTF-8 text
 * - docx            → mammoth (pure JS)
 * - xlsx/xls        → SheetJS → CSV text
 * - pdf/images      → kept as inline base64 for Gemini's multimodal reading
 *
 * Files over the inline limit for binary formats are passed by metadata only
 * (the analyzer will still infer structure from the filename).
 */

import mammoth from "mammoth";
import * as XLSX from "xlsx";
import { randomUUID } from "node:crypto";
import type { UploadedDocument } from "./types";

const MAX_BINARY_INLINE_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_TEXT_CHARS = 60_000;

function guessMime(ext: string): string {
  const map: Record<string, string> = {
    pdf: "application/pdf",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    webp: "image/webp",
    txt: "text/plain",
    md: "text/markdown",
    csv: "text/csv",
    eml: "message/rfc822",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    xls: "application/vnd.ms-excel",
  };
  return map[ext] ?? "application/octet-stream";
}

async function extractDocx(buf: Buffer): Promise<string | undefined> {
  try {
    const result = await mammoth.extractRawText({ buffer: buf });
    return result.value?.slice(0, MAX_TEXT_CHARS) || undefined;
  } catch {
    return undefined;
  }
}

function extractXlsx(buf: Buffer): string | undefined {
  try {
    const wb = XLSX.read(buf, { type: "buffer" });
    const sheets = wb.SheetNames.slice(0, 6)
      .map((name) => {
        const sheet = wb.Sheets[name];
        return sheet ? `--- Sheet: ${name} ---\n${XLSX.utils.sheet_to_csv(sheet)}` : "";
      })
      .join("\n\n");
    return (sheets || undefined)?.slice(0, MAX_TEXT_CHARS);
  } catch {
    return undefined;
  }
}

export async function extractDocument(file: File): Promise<UploadedDocument> {
  const name = file.name || "unnamed-file";
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  const mimeType = file.type || guessMime(ext);
  const id = `doc-${randomUUID().slice(0, 8)}`;
  const buf = Buffer.from(await file.arrayBuffer());

  let text: string | undefined;
  let base64: string | undefined;

  if (["txt", "md", "csv", "eml"].includes(ext)) {
    text = buf.toString("utf-8").slice(0, MAX_TEXT_CHARS);
  } else if (ext === "docx") {
    text = await extractDocx(buf);
  } else if (ext === "xlsx" || ext === "xls") {
    text = extractXlsx(buf);
  } else if (buf.length <= MAX_BINARY_INLINE_BYTES) {
    // PDFs and images go straight to Gemini as inline media.
    base64 = buf.toString("base64");
  }

  return {
    id,
    name,
    mimeType,
    sizeBytes: buf.length,
    text,
    base64,
  };
}

/** Validate + normalize documents coming from the client (defensive). */
export function normalizeDocuments(raw: unknown): UploadedDocument[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((d): d is Record<string, unknown> => Boolean(d) && typeof d === "object")
    .map((d) => ({
      id: String(d.id ?? Math.random().toString(36).slice(2, 10)),
      name: String(d.name ?? "document").slice(0, 200),
      mimeType: String(d.mimeType ?? "text/plain").slice(0, 120),
      sizeBytes: Math.min(Math.max(Number(d.sizeBytes) || 0, 0), 40 * 1024 * 1024),
      text: typeof d.text === "string" ? d.text.slice(0, 60_000) : undefined,
      base64: typeof d.base64 === "string" ? d.base64.slice(0, 11_000_000) : undefined,
      pages: typeof d.pages === "number" ? d.pages : undefined,
    }))
    .slice(0, 40);
}
