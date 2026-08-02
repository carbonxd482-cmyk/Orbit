/**
 * AI employee generation — the employees ORBIT recommends for a company.
 *
 * Slices from a provided analysis (no duplicate Gemini calls), or runs the
 * analysis pipeline when only documents are supplied.
 */

import { analyzeDocuments } from "./analysis";
import { buildDemoAnalysis } from "./demo";
import type { BusinessAnalysis, EmployeeProfile, UploadedDocument } from "./types";

export async function getEmployees(input: {
  documents?: UploadedDocument[];
  analysis?: BusinessAnalysis;
}): Promise<EmployeeProfile[]> {
  if (input.analysis) return input.analysis.employees;
  const analysis = input.documents?.length
    ? await analyzeDocuments(input.documents)
    : buildDemoAnalysis();
  return analysis.employees;
}
