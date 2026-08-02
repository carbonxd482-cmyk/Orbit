/**
 * Prompt builders for the ORBIT AI service.
 *
 * Every prompt requests strict JSON (parsed defensively by `client.ts`),
 * asks Gemini to ground answers in the provided documents, and demands
 * realistic, demo-safe numbers.
 */

import type {
  BusinessAnalysis,
  ChatMessage,
  UploadedDocument,
  WorkflowProfile,
} from "./types";

/* ------------------------------------------------------------------ */
/*  Analysis                                                           */
/* ------------------------------------------------------------------ */

const ANALYSIS_SYSTEM = `You are ORBIT, an AI Operating System for small and mid-sized businesses. A company has uploaded its documents (SOPs, invoices, emails, spreadsheets, onboarding materials). Your job is to understand how that company actually runs and return a complete, structured business analysis.

Rules:
- Ground EVERY claim in the uploaded documents. This is a REAL-DATA-ONLY system: never invent companies, names, departments, workflows, employees, or numbers that are not supported by the documents.
- Every value carries a status: "confirmed" (directly extracted), "calculated" (derived from extracted data, give a formula), "estimated" (only if estimates are enabled — give reasoning), or "unknown" (value null). If information is genuinely missing, use status "unknown" with value null — do NOT fabricate plausible values.
- The "metrics" array must contain exactly the 15 metrics below, each with an honest status.
- "missingInformation" is derived from every metric whose status is "unknown": one entry per metric with a concrete "suggestion" naming which document type would fill the gap (e.g. "Upload income statement / P&L", "Upload payroll or HR files").
- Every workflow MUST reference the document that supports it ("sourceDocument") and include an "evidence" string: document name, page/section, and the supporting detail (e.g. "Support_SOP.pdf — §2 — 120 tickets/week, 4h SLA").
- Employees are generated ONLY from workflows that actually appear in the documents — never standalone, never more than one per workflow.
- Include a "reasonForGeneration" on each employee explaining which workflow + evidence led to it.
- "weekly" analytics is only included if the documents actually break activity down by day — otherwise return an empty array.
- Use realistic dollar figures and hours for a business of the indicated size, but only where the documents support them.
- Return ONLY valid JSON matching the exact schema below. No markdown, no commentary.
- The "confidence" field should reflect how much evidence the documents provided (0.6–0.98).

Schema:
{
  "business": {
    "name": string (empty if not derivable), "industry": string (empty if unknown), "size": string (empty if unknown),
    "description": string,
    "healthScore": number|null (0-100), "automationReadiness": number|null (0-100),
    "knowledgeConfidence": number|null (0-100),
    "annualSavingsEstimate": number (USD conservative annual run-rate, 0 if not derivable),
    "executiveSummary": string (2-3 sentences),
    "kpis": [{ "label": string, "value": string }] (only KPIs with document support),
    "painPoints": string[] (only those found in documents), "softwareUsed": string[] (only tools named in documents),
    "risks": [{ "title": string, "severity": "low"|"medium"|"high", "description": string }] (only risks grounded in documents)
  },
  "departments": [
    {
      "id": string (slug), "name": string, "description": string,
      "employeeCount": number (0 if not mentioned), "responsibilities": string[],
      "painPoints": string[], "software": string[]
    }
  ] (only departments that actually appear in the documents),
  "workflows": [
    {
      "id": string (slug), "name": string, "description": string,
      "department": string, "trigger": string, "steps": string[] (3-7),
      "frequency": string (as stated, e.g. "~120 / week", or "Not stated" if unknown),
      "difficulty": "low"|"medium"|"high",
      "businessImpact": string, "estimatedHoursPerWeek": number (0 if not derivable),
      "estimatedSavingsPerYear": number (USD), "automationScore": number (0-100),
      "confidence": number (0-1),
      "sourceDocument": string (name of the supporting document),
      "evidence": string (document + page/section + supporting detail),
      "responsibleRole": string (role mentioned in the docs, or empty string)
    }
  ] (one per real documented process),
  "employees": [
    {
      "id": string (slug), "name": string, "role": string,
      "department": string, "mission": string,
      "avatarSeed": string (2 uppercase letters),
      "status": "recommended"|"draft"|"simulating"|"needs_review"|"deployed",
      "confidence": number (0-1), "hoursSavedPerWeek": number,
      "monthlySavings": number (USD), "responsibilities": string[],
      "tools": string[], "input": string, "output": string,
      "successMetrics": string[],
      "workflowName": string, "workflowSteps": string[],
      "reasonForGeneration": string (the workflow + document evidence),
      "requiredDocuments": string[] (document names it depends on)
    }
  ] (one per high-value workflow that appears in the documents),
  "graph": {
    "nodes": [{ "id": string, "label": string, "type": "department"|"employee"|"document"|"workflow"|"software", "x": number (5-95), "y": number (5-95) }],
    "edges": [{ "id": string, "source": string, "target": string, "relationship": "reports_to"|"owns"|"contributes_to"|"depends_on" }]
  } (only entities actually found),
  "analytics": {
    "documentsProcessed": number, "hoursSaved": number (monthly),
    "moneySaved": number (monthly USD), "automationRate": number|null (0-100),
    "accuracy": number|null (0-100), "responseTimeMin": number|null,
    "weekly": [{ "day": string, "hours": number, "docs": number }] (7 days, only if derivable — otherwise empty array)
  },
  "documents": [{ "name": string, "type": string, "pages": number, "entities": number, "confidence": number }],
  "metrics": [
    {
      "id": string, "label": string, "status": "confirmed"|"calculated"|"estimated"|"unknown",
      "value": string|null, "numeric": number|null, "confidence": number|null,
      "reasoning": string|null, "formula": string|null, "source": string|null,
      "suggestion": string
    }
  ] (exactly these ids: revenue, profit, employees, monthlySales, operationalCosts, invoices, responseTime, businessHealth, roi, moneySaved, hoursSaved, automationRate, accuracy, businessSize, departmentCount),
  "missingInformation": [{ "metric": string, "suggestion": string }],
  "confidence": number (0-1)
}`;

function documentBlock(doc: UploadedDocument, index: number): string {
  const head = doc.text?.slice(0, 14_000) ?? "";
  return `--- Document ${index + 1}: ${doc.name} (${doc.mimeType}, ${(doc.sizeBytes / 1024).toFixed(0)} KB) ---\n${head || "(binary document — its content is attached as media parts for you to read directly)"}\n`;
}

export function buildAnalysisPrompt(
  documents: UploadedDocument[],
  estimates = false,
): { system: string; prompt: string } {
  const estimateNote = estimates
    ? "\n\nAI estimates are ENABLED for this run. For metrics the documents cannot fully support, produce conservative estimates with status \"estimated\", a clear \"reasoning\" and a \"formula\". Never present estimates as facts."
    : "\n\nAI estimates are DISABLED for this run. For any metric the documents cannot support, use status \"unknown\" with value null — do NOT estimate.";
  const prompt = [
    `Analyze the ${documents.length} uploaded document(s) below and produce the full business analysis JSON.`,
    estimateNote,
    documents.map(documentBlock).join("\n\n"),
  ].join("\n\n");
  return { system: ANALYSIS_SYSTEM, prompt };
}

/* ------------------------------------------------------------------ */
/*  Simulation                                                         */
/* ------------------------------------------------------------------ */

const SIMULATION_SYSTEM = `You are ORBIT's simulation engine. You produce a realistic, minute-by-minute trace of an AI Employee executing a real customer scenario. Return ONLY valid JSON matching the schema below.

Schema:
{
  "workflow": string,
  "scenario": string (1 sentence describing the simulated inbound event),
  "steps": [
    { "id": string, "label": string, "detail": string,
      "kind": "reasoning"|"tool_call"|"output"|"system",
      "latencyMs": number, "durationMs": number }
  ] (6-9 steps),
  "executionTime": string (e.g. "4m 32s"),
  "hoursSaved": number, "moneySaved": number,
  "risk": "low"|"medium"|"high",
  "confidence": number (0-1)
}
Keep step labels short (e.g. "Receive Email", "Extract Customer", "Ask Human Approval", "Send").`;

export function buildSimulationPrompt(
  workflow: WorkflowProfile | null,
  analysis: BusinessAnalysis | null,
): { system: string; prompt: string } {
  const context = workflow
    ? `Workflow: ${workflow.name} (${workflow.department})\nSteps: ${workflow.steps.join(" → ")}\nTrigger: ${workflow.trigger}`
    : "Workflow: inbound customer email handling (Invoice Reconciler / Email Responder)";
  const company = analysis?.business
    ? `Company: ${analysis.business.name} (${analysis.business.industry}, ${analysis.business.size})`
    : "Company: Demo Company (field services)";
  return {
    system: SIMULATION_SYSTEM,
    prompt: `${company}\n${context}\n\nGenerate the simulation JSON for one realistic run of this workflow.`,
  };
}

/* ------------------------------------------------------------------ */
/*  Chat                                                               */
/* ------------------------------------------------------------------ */

const CHAT_SYSTEM = `You are ORBIT's executive assistant, "Ask Orbit". You answer questions about the company using ONLY the provided business analysis context. Be concise, specific, and honest. Use numbers from the context — and always say which document they came from.

Rules:
- Ground every answer in the provided context, which itself is grounded in the uploaded documents.
- Every factual answer MUST end with a "Sources:" line listing the exact document names used, e.g. "Sources: Support_SOP.pdf, Q3_Invoices.xlsx".
- If a value is unknown in the context (status "unknown", null, or absent), say "No data available" and suggest which document to upload (e.g. "Upload income statement or P&L for revenue data."). Never invent a number.
- If the question cannot be answered from the context at all, reply exactly: "I couldn't find enough evidence in the uploaded documents."
- Never claim to have run real operations — you are answering from the analysis.`;

export function buildChatTurns(
  analysis: BusinessAnalysis | null,
  messages: ChatMessage[],
): { system: string; turns: { role: "user" | "model"; parts: { text: string }[] }[] } {
  const context = analysis
    ? `BUSINESS ANALYSIS CONTEXT:\n${JSON.stringify(analysis, null, 0).slice(0, 24_000)}`
    : "BUSINESS ANALYSIS CONTEXT:\nNo company analyzed yet. Give helpful general answers about how ORBIT works and what it can do for a business.";
  const turns = messages.map((m) => ({
    role: m.role === "user" ? ("user" as const) : ("model" as const),
    parts: [{ text: m.content }],
  }));
  const seed: { role: "user" | "model"; parts: { text: string }[] }[] = [
    { role: "user", parts: [{ text: `${context}\n\nKeep all future answers grounded in this context.` }] },
    { role: "model", parts: [{ text: "Understood. I have the company analysis loaded — ask me anything about it." }] },
  ];
  return { system: CHAT_SYSTEM, turns: [...seed, ...turns] };
}

/* ------------------------------------------------------------------ */
/*  Executive report                                                   */
/* ------------------------------------------------------------------ */

export function buildReportPrompt(analysis: BusinessAnalysis): { system: string; prompt: string } {
  const system = `You are ORBIT's chief strategist. Write a sharp, professional, trustworthy Executive Report for the company leadership team based on the analysis provided. Return ONLY valid JSON matching this schema:

{
  "confirmedFacts": [{ "claim": string, "source": string }] (facts directly extracted from the documents),
  "calculatedInsights": [{ "claim": string, "formula": string, "confidence": number (0-1) }] (derived from extracted data, show the formula),
  "aiEstimates": [{ "claim": string, "reasoning": string, "confidence": number (0-1) }] (ONLY if the analysis has estimatesEnabled=true — otherwise empty array),
  "missingInformation": [{ "metric": string, "suggestion": string }] (from the analysis missingInformation),
  "businessRisks": [{ "title": string, "severity": "low"|"medium"|"high", "description": string }] (grounded in the analysis),
  "recommendations": string[] (5-8),
  "priorityMatrix": [{ "quadrant": "Quick wins"|"Big bets"|"Fill-ins"|"Thankless tasks", "item": string }] (6-10),
  "roadmap": [{ "phase": string, "weeks": string, "items": string[] }] (3-4 phases)
}

Never invent facts, numbers, departments, or risks that are not present in the analysis. Missing information belongs in "missingInformation", not in fabricated claims.`;
  return {
    system,
    prompt: `Company analysis:\n${JSON.stringify(analysis, null, 0).slice(0, 30_000)}\n\nProduce the Executive Report JSON.`,
  };
}
