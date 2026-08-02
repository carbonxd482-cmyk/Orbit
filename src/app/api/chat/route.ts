import { NextResponse } from "next/server";
import { orbitChat } from "@/lib/ai/chat";
import { demoChatReply } from "@/lib/ai/demo";
import { hasGeminiKey } from "@/lib/ai/client";
import type { BusinessAnalysis, ChatMessage } from "@/lib/ai/types";

export const runtime = "nodejs";
export const maxDuration = 90;

const MAX_CONTEXT_CHARS = 60_000;

function sanitizeAnalysis(raw: unknown): BusinessAnalysis | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as BusinessAnalysis;
  return a.business && Array.isArray(a.workflows) && Array.isArray(a.employees) ? a : null;
}

/** POST { messages, analysis?, stream? } → streamed text reply (or { reply }). */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const messages: ChatMessage[] = Array.isArray(body.messages)
    ? body.messages
        .filter((m): m is ChatMessage => Boolean(m) && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .slice(-12)
    : [];
  const analysis = sanitizeAnalysis(body.analysis);

  if (messages.length === 0) {
    return NextResponse.json({ ok: true, provider: "demo", data: { reply: "Ask me anything about your business." } });
  }

  const shouldStream = body.stream !== false;

  if (!shouldStream) {
    let reply = "";
    for await (const chunk of orbitChat(messages, analysis)) reply += chunk;
    return NextResponse.json({ ok: true, provider: hasGeminiKey() ? "gemini" : "demo", data: { reply } });
  }

  // Guard against absurd payloads (defensive only — demo keeps everything tiny).
  const rawJson = JSON.stringify({ messages, analysis }).length;
  if (rawJson > MAX_CONTEXT_CHARS) {
    const reply = demoChatReply(messages[messages.length - 1]!.content, null);
    return NextResponse.json({ ok: true, provider: "demo", data: { reply } });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of orbitChat(messages, analysis)) {
          controller.enqueue(encoder.encode(chunk));
        }
      } catch {
        controller.enqueue(encoder.encode("Something went wrong — let me rephrase that."));
      } finally {
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
