/**
 * Tiny in-memory result cache for the AI layer.
 *
 * Identical analyses (same documents, same hash) reuse the previous Gemini
 * response instead of paying for a duplicate call — a hard requirement for
 * the demo (navigate away and back, re-run, etc.).
 */

import { createHash } from "node:crypto";

interface CacheEntry {
  value: unknown;
  expiresAt: number;
}

const store = new Map<string, CacheEntry>();
const MAX_ENTRIES = 60;
const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function hashInput(input: unknown): string {
  return createHash("sha256").update(JSON.stringify(input ?? {})).digest("hex");
}

export function cacheGet<T>(key: string): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function cacheSet<T>(key: string, value: T, ttlMs: number = DEFAULT_TTL_MS): T {
  if (store.size >= MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest) store.delete(oldest);
  }
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

/** Returns the cached value, or computes + caches it. */
export async function cacheOrCompute<T>(
  key: string,
  compute: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL_MS,
): Promise<T> {
  const cached = cacheGet<T>(key);
  if (cached !== undefined) return cached;
  const value = await compute();
  return cacheSet(key, value, ttlMs);
}
