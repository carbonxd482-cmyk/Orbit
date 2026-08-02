"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { BusinessAnalysis } from "@/lib/ai/types";
import { getAiMode } from "@/lib/orbit-client";

export type AiMode = "gemini" | "demo";

/**
 * Orbit state provider — the single source of truth for the current business
 * analysis across all pages.
 *
 * The Upload page writes the analysis after the document pipeline completes;
 * every other page (AI Employees, Knowledge Graph, Business Map, Analytics,
 * Simulation, chat, report) reads it, falling back to mock data when no
 * analysis has been run yet. Persisted to localStorage so navigation (and
 * reloads) keep the "wow" state alive during a judge demo.
 *
 * NOTE: bumping STORAGE_KEY (or the shape check in `safeParse`) is a migration
 * — older stored analyses that predate the credibility model are ignored so
 * pages never crash on missing `metrics`/`missingInformation` fields.
 */

const STORAGE_KEY = "orbit:analysis:v2";

interface OrbitContextValue {
  analysis: BusinessAnalysis | null;
  provider: "gemini" | "demo" | null;
  /** REAL-DATA-ONLY (gemini) vs Demo Mode (demo). Defaults to "demo" until probed. */
  aiMode: AiMode;
  setAnalysis: (analysis: BusinessAnalysis) => void;
  reset: () => void;
}

const OrbitContext = createContext<OrbitContextValue | null>(null);

function safeParse(raw: string | null): BusinessAnalysis | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as BusinessAnalysis;
    if (
      parsed &&
      parsed.business &&
      Array.isArray(parsed.workflows) &&
      Array.isArray(parsed.employees) &&
      // Credibility-model fields: older stored analyses without these are
      // ignored so every page can safely read metrics/missingInformation.
      Array.isArray(parsed.metrics) &&
      Array.isArray(parsed.missingInformation)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function OrbitProvider({ children }: { children: ReactNode }) {
  const [analysis, setAnalysisState] = useState<BusinessAnalysis | null>(null);
  const [aiMode, setAiMode] = useState<AiMode>("demo");

  // Hydrate from localStorage once (client-only). Pages fall back to mock data
  // until this resolves, so there is no visible flash.
  useEffect(() => {
    const stored = safeParse(window.localStorage.getItem(STORAGE_KEY));
    if (stored) setAnalysisState(stored);
  }, []);

  // Probe whether a Gemini key is configured (REAL-DATA-ONLY vs Demo Mode).
  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const mode = await getAiMode();
        if (mounted) setAiMode(mode);
      } catch {
        // probe failure → stay in demo mode
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const setAnalysis = useCallback((next: BusinessAnalysis) => {
    setAnalysisState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage may be unavailable (private mode) — non-fatal
    }
  }, []);

  const reset = useCallback(() => {
    setAnalysisState(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<OrbitContextValue>(
    () => ({
      analysis,
      provider: analysis ? analysis.provider : null,
      aiMode,
      setAnalysis,
      reset,
    }),
    [analysis, aiMode, setAnalysis, reset],
  );

  // IMPORTANT: the provider must ALWAYS wrap children — consumers call
  // useOrbit() during SSR and on first render, so an early return here would
  // throw "useOrbit must be used within OrbitProvider" on every wired page.
  return <OrbitContext.Provider value={value}>{children}</OrbitContext.Provider>;
}

export function useOrbit(): OrbitContextValue {
  const ctx = useContext(OrbitContext);
  if (!ctx) throw new Error("useOrbit must be used within OrbitProvider");
  return ctx;
}
