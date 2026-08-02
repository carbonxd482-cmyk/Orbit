/**
 * Workflow discovery — returns the workflows for a company.
 *
 * When an analysis is supplied it is sliced directly (no duplicate Gemini
 * calls). When only documents are supplied, the analysis pipeline runs once
 * (cached) and its workflows are returned.
 */

import { analyzeDocuments } from "./analysis";
import { buildDemoAnalysis } from "./demo";
import type { BusinessAnalysis, UploadedDocument, WorkflowProfile } from "./types";

export async function getWorkflows(input: {
  documents?: UploadedDocument[];
  analysis?: BusinessAnalysis;
}): Promise<WorkflowProfile[]> {
  if (input.analysis) return input.analysis.workflows;
  const analysis = input.documents?.length
    ? await analyzeDocuments(input.documents)
    : buildDemoAnalysis();
  return analysis.workflows;
}
