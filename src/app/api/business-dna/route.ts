import { NextResponse } from "next/server";
import { getBusinessDna } from "@/lib/ai/analysis";
import { buildDemoAnalysis } from "@/lib/ai/demo";
import { hasGeminiKey } from "@/lib/ai/client";
import { normalizeDocuments } from "@/lib/ai/extract";
import type { BusinessAnalysis } from "@/lib/ai/types";

export const runtime = "nodejs";
export const maxDuration = 120;

/** POST { documents?, analysis? } → { business } Business DNA profile. */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const analysis = body.analysis as BusinessAnalysis | undefined;
    const documents = normalizeDocuments(body.documents);
    const { business } = await getBusinessDna({ documents, analysis });
    return NextResponse.json({ ok: true, provider: analysis?.provider ?? "demo", data: { business } });
  } catch (err) {
    console.error("[ORBIT] /api/business-dna failed:", err instanceof Error ? err.message : err);
    if (hasGeminiKey()) {
      return NextResponse.json({ ok: false, provider: "gemini", error: "Analysis failed" });
    }
    const demo = buildDemoAnalysis();
    return NextResponse.json({ ok: true, provider: "demo", data: { business: demo.business } });
  }
}
