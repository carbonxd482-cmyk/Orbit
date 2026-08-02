import { NextResponse } from "next/server";
import { extractDocument } from "@/lib/ai/extract";

export const runtime = "nodejs";
export const maxDuration = 60;

/** POST multipart/form-data → extracted documents. Never 500s. */
export async function POST(req: Request) {
  try {
    const form = await req.formData().catch(() => null);
    if (!form) {
      return NextResponse.json({ ok: false, provider: "demo", error: "Expected multipart form data" }, { status: 400 });
    }
    const files = form.getAll("files").filter((f): f is File => f instanceof File);
    if (files.length === 0) {
      return NextResponse.json({ ok: false, provider: "demo", error: "No files provided" }, { status: 400 });
    }
    const documents = [];
    for (const file of files) {
      try {
        documents.push(await extractDocument(file));
      } catch {
        // skip unreadable files individually
      }
    }
    return NextResponse.json({ ok: true, provider: "demo", data: { documents } });
  } catch {
    return NextResponse.json({ ok: false, provider: "demo", error: "Upload failed" }, { status: 400 });
  }
}
