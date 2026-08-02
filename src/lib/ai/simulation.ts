/**
 * Simulation — a realistic execution trace of an AI Employee on a workflow.
 *
 * Uses Gemini when available (cached by workflow name), otherwise returns the
 * deterministic demo simulation.
 */

import { buildSimulationPrompt } from "./prompts";
import { clamp, generateJson, hasGeminiKey } from "./client";
import { buildDemoSimulation } from "./demo";
import { cacheOrCompute, hashInput } from "./cache";
import type { BusinessAnalysis, SimulationResult, WorkflowProfile } from "./types";

function normalizeSimulation(raw: Partial<SimulationResult>): SimulationResult {
  return {
    workflow: raw.workflow ?? "Customer Email Handling",
    scenario: raw.scenario ?? "A realistic inbound event for this workflow",
    steps: Array.isArray(raw.steps) && raw.steps.length > 0 ? raw.steps.slice(0, 12) : [],
    executionTime: raw.executionTime ?? "4m 32s",
    hoursSaved: Math.round(Number(raw.hoursSaved) || 0),
    moneySaved: Math.round(Number(raw.moneySaved) || 0),
    risk: raw.risk ?? "low",
    confidence: clamp(Number(raw.confidence) || 0.9, 0, 1),
  };
}

export async function getSimulation(input: {
  workflow?: WorkflowProfile | null;
  analysis?: BusinessAnalysis | null;
}): Promise<SimulationResult> {
  const workflow = input.workflow ?? null;
  const key = hashInput({ v: 1, workflow: workflow?.name ?? "default", business: input.analysis?.business?.name ?? "none" });

  return cacheOrCompute(key, async () => {
    if (hasGeminiKey()) {
      const { system, prompt } = buildSimulationPrompt(workflow, input.analysis ?? null);
      const raw = await generateJson<Partial<SimulationResult>>({
        system,
        prompt,
        temperature: 0.6,
      });
      const normalized = normalizeSimulation(raw);
      if (normalized.steps.length >= 4) return normalized;
      // Invalid Gemini output in real mode → fail visibly rather than fake it.
      throw new Error("Simulation output failed validation");
    }
    return buildDemoSimulation(workflow?.name);
  });
}
