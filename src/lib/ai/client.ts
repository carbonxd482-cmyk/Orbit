/**
 * Reusable Gemini client for the ORBIT AI service.
 *
 * - Reads `GEMINI_API_KEY` (and optional `GEMINI_MODEL`) from env. Never
 *   hardcoded, never exposed to the client.
 * - `generateJson` returns strict JSON with a single retry on transient
 *   failures and a hard timeout.
 * - `streamChat` streams token chunks for the chat experience.
 * - `hasGeminiKey()` lets callers switch to the deterministic demo fallback.
 */

import { GoogleGenAI } from "@google/genai";
import type { BusinessAnalysis } from "./types";

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function getModel(): string {
  return process.env.GEMINI_MODEL ?? "gemini-3.6-flash";
}

/** A single content part: plain text and/or inline base64 media. */
export interface ContentPart {
  text?: string;
  inlineData?: { mimeType: string; data: string };
}

export interface ChatTurn {
  role: "user" | "model";
  parts: ContentPart[];
}

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!client) {
    client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return client;
}

function extractJson(raw: string): string {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1]!.trim();
  const start = text.search(/[\[{]/);
  const end = Math.max(text.lastIndexOf("]"), text.lastIndexOf("}"));
  if (start === -1 || end === -1 || end <= start) throw new Error("No JSON payload found");
  return text.slice(start, end + 1);
}

function timeoutReject(ms: number): Promise<never> {
  return new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`Gemini request timed out after ${ms}ms`)), ms),
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function withRetry<T>(fn: () => Promise<T>, timeoutMs: number): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await Promise.race([fn(), timeoutReject(timeoutMs)]);
    } catch (err) {
      lastErr = err;
      if (attempt === 0) await sleep(700);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Gemini request failed");
}

export interface GenerateJsonOptions {
  system?: string;
  prompt: string;
  parts?: ContentPart[];
  temperature?: number;
  timeoutMs?: number;
}

/** Ask Gemini for strict JSON. Throws on failure — callers fall back to demo. */
export async function generateJson<T>(opts: GenerateJsonOptions): Promise<T> {
  const contents = [{ role: "user" as const, parts: [{ text: opts.prompt }, ...(opts.parts ?? [])] }];
  const result = await withRetry(
    async () =>
      getClient().models.generateContent({
        model: getModel(),
        contents,
        config: {
          systemInstruction: opts.system ? { parts: [{ text: opts.system }] } : undefined,
          responseMimeType: "application/json",
          temperature: opts.temperature ?? 0.2,
        },
      }),
    opts.timeoutMs ?? 90_000,
  );
  const text = result.text;
  if (!text) throw new Error("Empty Gemini response");
  return JSON.parse(extractJson(text)) as T;
}

export interface StreamChatOptions {
  system: string;
  turns: ChatTurn[];
  temperature?: number;
}

/** Stream a chat reply token-by-token. */
export async function* streamChat(opts: StreamChatOptions): AsyncGenerator<string> {
  const stream = await getClient().models.generateContentStream({
    model: getModel(),
    contents: opts.turns,
    config: {
      systemInstruction: { parts: [{ text: opts.system }] },
      temperature: opts.temperature ?? 0.4,
    },
  });
  for await (const chunk of stream) {
    const text = chunk.text;
    if (text) yield text;
  }
}

/** Parse a "$12,480" style string into a number (defensive). */
export function parseUsd(value: string | number): number {
  if (typeof value === "number") return value;
  const n = Number(value.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/** Clamp helpers used by validation across the service layer. */
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Light validation of a Gemini-produced analysis. If the essential shape is
 * missing, throws so the caller can fall back to the demo dataset.
 */
export function assertAnalysisShape(raw: Partial<BusinessAnalysis>): BusinessAnalysis {
  if (!raw || typeof raw !== "object") throw new Error("Invalid analysis payload");
  if (!Array.isArray(raw.workflows) || !Array.isArray(raw.employees) || !Array.isArray(raw.departments)) {
    throw new Error("Analysis missing core arrays");
  }
  return raw as BusinessAnalysis;
}
