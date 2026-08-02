import { NextResponse } from "next/server";
import { hasGeminiKey } from "@/lib/ai/client";

export const runtime = "nodejs";
// GET must evaluate at request time — a static prerender would bake the
// build-time value of hasGeminiKey() and never reflect a later key change.
export const dynamic = "force-dynamic";

/**
 * Lightweight capability probe: tells the client whether the app is running
 * in REAL-DATA-ONLY mode (Gemini key present) or Demo Mode (no key).
 * Pages use this to decide between honest empty states and mock data.
 */
export async function GET() {
  return NextResponse.json({ ok: true, data: { gemini: hasGeminiKey() } });
}
