import { NextResponse } from "next/server";
import { getSimulation } from "@/lib/ai/simulation";
import { buildDemoSimulation } from "@/lib/ai/demo";
import { hasGeminiKey } from "@/lib/ai/client";
import type { BusinessAnalysis, WorkflowProfile } from "@/lib/ai/types";

export const runtime = "nodejs";
export const maxDuration = 90;

/** POST { workflow?, analysis? } → { simulation }. */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const analysis = (body.analysis as BusinessAnalysis | null) ?? null;
    const workflow = (body.workflow as WorkflowProfile | null) ?? null;
    const simulation = await getSimulation({ workflow, analysis });
    return NextResponse.json({ ok: true, provider: "demo", data: { simulation } });
  } catch (err) {
    console.error("[ORBIT] /api/simulation failed:", err instanceof Error ? err.message : err);
    if (hasGeminiKey()) {
      return NextResponse.json({ ok: false, provider: "gemini", error: "Analysis failed" });
    }
    const demo = buildDemoSimulation();
    return NextResponse.json({ ok: true, provider: "demo", data: { simulation: demo } });
  }
}
