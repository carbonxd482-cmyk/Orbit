import { NextResponse } from "next/server";
import { getWorkflows } from "@/lib/ai/workflow";
import { buildDemoAnalysis } from "@/lib/ai/demo";
import { hasGeminiKey } from "@/lib/ai/client";
import { normalizeDocuments } from "@/lib/ai/extract";
import type { BusinessAnalysis } from "@/lib/ai/types";

export const runtime = "nodejs";
export const maxDuration = 120;

/** POST { documents?, analysis? } → { workflows }. */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const analysis = body.analysis as BusinessAnalysis | undefined;
    const documents = normalizeDocuments(body.documents);
    const workflows = await getWorkflows({ documents, analysis });
    return NextResponse.json({ ok: true, provider: analysis?.provider ?? "demo", data: { workflows } });
  } catch (err) {
    console.error("[ORBIT] /api/workflows failed:", err instanceof Error ? err.message : err);
    if (hasGeminiKey()) {
      return NextResponse.json({ ok: false, provider: "gemini", error: "Analysis failed" });
    }
    const demo = buildDemoAnalysis();
    return NextResponse.json({ ok: true, provider: "demo", data: { workflows: demo.workflows } });
  }
}
