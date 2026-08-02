/**
 * Executive report — a structured strategy document for leadership.
 *
 * Uses Gemini when available (cached by analysis hash), otherwise returns the
 * deterministic demo report. Also provides a markdown renderer.
 */

import { buildReportPrompt } from "./prompts";
import { generateJson, hasGeminiKey } from "./client";
import { buildDemoReport, reportToMarkdown } from "./demo";
import { cacheOrCompute, hashInput } from "./cache";
import type { BusinessAnalysis, ExecutiveReportData } from "./types";

function normalizeReport(raw: Partial<ExecutiveReportData>): ExecutiveReportData {
  return {
    business: raw.business ?? { name: "", industry: "", size: "", description: "", healthScore: null, automationReadiness: null, knowledgeConfidence: null, annualSavingsEstimate: 0, executiveSummary: "", kpis: [], painPoints: [], softwareUsed: [], risks: [] },
    confirmedFacts: Array.isArray(raw.confirmedFacts) ? raw.confirmedFacts.slice(0, 12) : [],
    calculatedInsights: Array.isArray(raw.calculatedInsights) ? raw.calculatedInsights.slice(0, 12) : [],
    aiEstimates: Array.isArray(raw.aiEstimates) ? raw.aiEstimates.slice(0, 12) : [],
    missingInformation: Array.isArray(raw.missingInformation) ? raw.missingInformation.slice(0, 20) : [],
    businessRisks: Array.isArray(raw.businessRisks) ? raw.businessRisks.slice(0, 10) : [],
    workflows: Array.isArray(raw.workflows) ? raw.workflows.slice(0, 16) : [],
    departments: Array.isArray(raw.departments) ? raw.departments : [],
    employees: Array.isArray(raw.employees) ? raw.employees : [],
    savings: Math.round(Number(raw.savings) || 0),
    recommendations: Array.isArray(raw.recommendations) ? raw.recommendations.slice(0, 12) : [],
    priorityMatrix: Array.isArray(raw.priorityMatrix) ? raw.priorityMatrix.slice(0, 16) : [],
    roadmap: Array.isArray(raw.roadmap) ? raw.roadmap.slice(0, 6) : [],
  };
}

export async function getReport(analysis: BusinessAnalysis | null): Promise<ExecutiveReportData> {
  if (!analysis) return buildDemoReport(null);
  const key = hashInput({ v: 1, business: analysis.business?.name, wf: analysis.workflows?.map((w) => w.name) });

  return cacheOrCompute(key, async () => {
    if (hasGeminiKey()) {
      const { system, prompt } = buildReportPrompt(analysis);
      const raw = await generateJson<Partial<ExecutiveReportData>>({
        system,
        prompt,
        temperature: 0.5,
      });
      const normalized = normalizeReport(raw);
      if (normalized.recommendations.length >= 3) {
        return { ...normalized, business: analysis.business, savings: normalized.savings || analysis.business.annualSavingsEstimate };
      }
      // Invalid Gemini output in real mode → fail visibly rather than fake it.
      throw new Error("Report output failed validation");
    }
    return buildDemoReport(analysis);
  });
}

export { reportToMarkdown };
