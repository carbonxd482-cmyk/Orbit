/**
 * Chat — "Ask Orbit", the executive assistant.
 *
 * Streams a Gemini reply when a key is available. In demo mode it streams a
 * rule-based reply generated from the current analysis, so the experience
 * feels intelligent either way.
 */

import { buildChatTurns } from "./prompts";
import { hasGeminiKey, streamChat } from "./client";
import { demoChatReply } from "./demo";
import type { BusinessAnalysis, ChatMessage } from "./types";

function wordStream(text: string): AsyncGenerator<string> {
  const words = text.split(/(\s+)/);
  let i = 0;
  return (async function* () {
    for (; i < words.length; i++) {
      yield words[i]!;
      await new Promise((r) => setTimeout(r, 24));
    }
  })();
}

const NO_DATA_REPLY =
  "I couldn't find enough information in the uploaded documents. Upload business files first — then I can answer questions about your departments, workflows, and savings.";

/**
 * Stream a reply for the conversation. Never throws.
 *
 * REAL-DATA-ONLY mode: with a Gemini key, answers come only from the analysis
 * (which is grounded in the uploaded documents). With no analysis, or if
 * Gemini fails, Orbit says it cannot find the information instead of
 * hallucinating. Demo mode (no key) keeps the rule-based demo answers.
 */
export async function* orbitChat(
  messages: ChatMessage[],
  analysis: BusinessAnalysis | null,
): AsyncGenerator<string> {
  if (hasGeminiKey()) {
    if (!analysis) {
      yield NO_DATA_REPLY;
      return;
    }
    try {
      const { system, turns } = buildChatTurns(analysis, messages.slice(-12));
      const reply = streamChat({ system, turns });
      for await (const chunk of reply) {
        if (chunk) yield chunk;
      }
      return;
    } catch (err) {
      console.error(
        "[ORBIT] Gemini chat failed:",
        err instanceof Error ? err.message : err,
      );
      yield "I couldn't find enough information in the uploaded documents. If this keeps happening, try re-uploading the files.";
      return;
    }
  }
  const reply = demoChatReply(messages[messages.length - 1]?.content ?? "", analysis);
  for await (const chunk of wordStream(reply)) {
    yield chunk;
  }
}
