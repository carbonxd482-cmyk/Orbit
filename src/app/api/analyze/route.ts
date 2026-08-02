import { NextResponse } from "next/server";
import { analyzeDocuments } from "@/lib/ai/analysis";
import { buildDemoAnalysis } from "@/lib/ai/demo";
import { hasGeminiKey } from "@/lib/ai/client";
import { normalizeDocuments } from "@/lib/ai/extract";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * POST { documents, estimates? } → full business analysis.
 *
 * REAL-DATA-ONLY mode (key present): a Gemini failure returns ok:false so the
 * UI can show "Analysis failed. Retry" — never fabricated data. Demo mode
 * (no key) always returns the deterministic demo dataset.
 *
 * `estimates` gates AI estimates: unknown metrics stay "No data available"
 * unless the user explicitly enabled estimates.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    const documents = normalizeDocuments(body.documents);
    const estimates = body.estimates === true;
    if (documents.length === 0) {
      if (hasGeminiKey()) {
        return NextResponse.json({ ok: false, provider: "gemini", error: "No documents provided" });
      }
      const demo = buildDemoAnalysis(undefined, estimates);
      return NextResponse.json({ ok: true, provider: demo.provider, data: demo });
    }
    const analysis = await analyzeDocuments(documents, estimates);
    return NextResponse.json({ ok: true, provider: analysis.provider, data: analysis });
  } catch (err) {
    console.error("[ORBIT] /api/analyze failed:", err instanceof Error ? err.message : err);
    if (hasGeminiKey()) {
      return NextResponse.json({ ok: false, provider: "gemini", error: "Analysis failed" });
    }
    const demo = buildDemoAnalysis(undefined, body.estimates === true);
    return NextResponse.json({ ok: true, provider: "demo", data: demo });
  }
}
