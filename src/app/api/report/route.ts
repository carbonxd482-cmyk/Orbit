import { NextResponse } from "next/server";
import { getReport, reportToMarkdown } from "@/lib/ai/report";
import { buildDemoReport } from "@/lib/ai/demo";
import { hasGeminiKey } from "@/lib/ai/client";
import type { BusinessAnalysis } from "@/lib/ai/types";

export const runtime = "nodejs";
export const maxDuration = 120;

/** POST { analysis? } → { report (object), markdown }. */
export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const analysis = (body.analysis as BusinessAnalysis | null) ?? null;
    const report = await getReport(analysis);
    const markdown = reportToMarkdown(report);
    return NextResponse.json({
      ok: true,
      provider: analysis?.provider ?? "demo",
      data: { report, markdown },
    });
  } catch (err) {
    console.error("[ORBIT] /api/report failed:", err instanceof Error ? err.message : err);
    if (hasGeminiKey()) {
      return NextResponse.json({ ok: false, provider: "gemini", error: "Analysis failed" });
    }
    const report = buildDemoReport(null);
    return NextResponse.json({ ok: true, provider: "demo", data: { report, markdown: reportToMarkdown(report) } });
  }
}
