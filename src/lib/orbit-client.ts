/**
 * Client-side bridge between the ORBIT pages and the AI API routes.
 *
 * - fetch helpers for every route (with graceful failure → demo fallback data)
 * - adapters that map a `BusinessAnalysis` into the exact mock-data shapes the
 *   existing pages render, so the AI results light up the current UI without
 *   rebuilding any component.
 */

import { SAMPLE_DOCUMENTS } from "@/lib/ai/demo";
import type {
  BusinessAnalysis,
  ChatMessage,
  DataStatus,
  EmployeeProfile,
  MetricFact,
  SimulationResult,
  UploadedDocument,
  WorkflowProfile,
} from "@/lib/ai/types";
import type {
  MockAIEmployee,
  MockDepartment,
  MockGraphEdge,
  MockGraphNode,
  MockSimulationRun,
} from "@/lib/mock-data";

/* ------------------------------------------------------------------ */
/*  API helpers                                                        */
/* ------------------------------------------------------------------ */

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`API ${url} failed: ${res.status}`);
  return (await res.json()) as T;
}

/** Probe whether the server is in REAL-DATA-ONLY (gemini) or demo mode. */
export async function getAiMode(): Promise<"gemini" | "demo"> {
  const res = await fetch("/api/ai-mode", { cache: "no-store" });
  if (!res.ok) return "demo";
  const json = (await res.json()) as { ok: boolean; data?: { gemini: boolean } };
  return json.data?.gemini ? "gemini" : "demo";
}

/** Analyze documents (sample docs when none supplied) → full analysis. */
export async function analyzeDocuments(
  documents?: UploadedDocument[],
  estimates = false,
): Promise<BusinessAnalysis> {
  const payload = documents && documents.length > 0 ? documents : SAMPLE_DOCUMENTS;
  const res = await postJson<{ ok: boolean; provider: string; data?: BusinessAnalysis; error?: string }>(
    "/api/analyze",
    { documents: payload, estimates },
  );
  if (!res.ok || !res.data) {
    throw new Error(res.error ?? "Analysis failed");
  }
  return res.data;
}

/** Upload real files (multipart) → extracted documents for analysis. */
export async function uploadFiles(files: File[]): Promise<UploadedDocument[]> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  const res = await fetch("/api/upload", { method: "POST", body: form });
  if (!res.ok) throw new Error("Upload failed");
  const json = (await res.json()) as { ok: boolean; data?: { documents: UploadedDocument[] } };
  return json.data?.documents ?? [];
}

/** Generate a simulation trace for a workflow. */
export async function fetchSimulation(
  analysis: BusinessAnalysis | null,
  workflowName?: string,
  signal?: AbortSignal,
): Promise<SimulationResult> {
  const res = await postJson<{ ok: boolean; data?: { simulation: SimulationResult }; error?: string }>(
    "/api/simulation",
    {
      workflow: analysis?.workflows.find((w) => w.name === workflowName) ?? null,
      analysis,
    },
    signal,
  );
  if (!res.ok || !res.data?.simulation) {
    throw new Error(res.error ?? "Simulation failed");
  }
  return res.data.simulation;
}

/** Stream a chat reply token-by-token. Resolves to the full reply. */
export async function streamChatReply(
  messages: ChatMessage[],
  analysis: BusinessAnalysis | null,
  onChunk: (text: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, analysis, stream: true }),
    signal,
  });
  if (!res.ok || !res.body) throw new Error("Chat failed");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    full += chunk;
    onChunk(chunk);
  }
  return full;
}

/** Fetch the executive report (object + markdown). */
export async function fetchReport(
  analysis: BusinessAnalysis | null,
): Promise<{ report: unknown; markdown: string }> {
  const res = await postJson<{ ok: boolean; data?: { report: unknown; markdown: string }; error?: string }>(
    "/api/report",
    { analysis },
  );
  if (!res.ok || !res.data) {
    throw new Error(res.error ?? "Report failed");
  }
  return res.data;
}

/* ------------------------------------------------------------------ */
/*  Adapters — AI analysis → the exact shapes the pages already render  */
/* ------------------------------------------------------------------ */

const ACCENTS = ["primary", "success", "info", "warning"] as const;

export function analysisToDepartments(analysis: BusinessAnalysis): MockDepartment[] {
  return analysis.departments.map((d, i) => {
    // REAL-DATA-ONLY: a department with no documented workflows shows none —
    // never invent a synthetic "{name} Operations" workflow.
    const found = analysis.workflows.filter((w) => w.department === d.name);
    return {
      id: d.id,
      name: d.name,
      description: d.description,
      employeeCount: d.employeeCount,
      accent: ACCENTS[i % ACCENTS.length]!,
      workflows: found.map((w) => ({
        id: w.id,
        name: w.name,
        frequency: w.frequency,
        timeSavedPerWeek: `${w.estimatedHoursPerWeek}h`,
        confidence: w.confidence,
        steps: w.steps,
        evidence: w.evidence ?? w.sourceDocument,
      })),
    };
  });
}

export function analysisToEmployees(analysis: BusinessAnalysis): MockAIEmployee[] {
  return analysis.employees.map((e) => toMockEmployee(e, analysis.business?.name ?? "the company"));
}

function toMockEmployee(e: EmployeeProfile, company: string): MockAIEmployee {
  // REAL-DATA-ONLY: no simulation runs exist yet — the employee was just
  // generated from the analysis. Never invent past run history.
  const history: MockSimulationRun[] = [];
  return {
    id: e.id,
    name: e.name,
    role: e.role,
    department: e.department,
    avatarSeed: e.avatarSeed || e.name.slice(0, 2).toUpperCase(),
    status: e.status,
    confidence: e.confidence,
    hoursSavedPerWeek: e.hoursSavedPerWeek,
    costSavedPerMonth: `$${e.monthlySavings.toLocaleString()}`,
    description: e.mission,
    responsibilities: e.responsibilities,
    prompt: `You are ${e.name}, the ${e.role} at ${company}. ${e.mission} Responsibilities: ${e.responsibilities.join("; ")}. Tools: ${e.tools.join(", ")}. Input: ${e.input}. Output: ${e.output}. Success is measured by: ${e.successMetrics.join(", ")}. Never fabricate results; escalate anything below 90% confidence.`,
    tools: e.tools,
    workflowName: e.workflowName,
    workflowSteps: e.workflowSteps,
    reasonForGeneration: e.reasonForGeneration,
    requiredDocuments: e.requiredDocuments,
    simulationHistory: history,
    // REAL-DATA-ONLY: performance figures are not measured until the employee
    // actually runs — fields stay null and render as "No data available".
    performance: {
      accuracy: null,
      tasksCompleted: null,
      avgResponseMs: null,
      uptime: null,
      latencyReduction: null,
    },
  };
}

export function analysisToGraph(analysis: BusinessAnalysis): { nodes: MockGraphNode[]; edges: MockGraphEdge[] } {
  const graph = analysis.graph;
  if (graph.nodes.length > 0 && graph.edges.length > 0) {
    return {
      nodes: graph.nodes.map((n) => ({ id: n.id, label: n.label, type: n.type, x: n.x, y: n.y })),
      edges: graph.edges.map((e) => ({ id: e.id, source: e.source, target: e.target, relationship: e.relationship })),
    };
  }
  // Fallback: derive a small graph from departments + workflows + documents.
  const nodes: MockGraphNode[] = [];
  const edges: MockGraphEdge[] = [];
  analysis.departments.forEach((d, i) => {
    const deptId = `dept-${d.id}`;
    nodes.push({ id: deptId, label: d.name, type: "department", x: 10 + (i % 3) * 40, y: 12 + Math.floor(i / 3) * 14 });
    const wf = analysis.workflows.find((w) => w.department === d.name);
    if (wf) {
      const wfId = `wf-${wf.id}`;
      nodes.push({ id: wfId, label: wf.name, type: "workflow", x: 10 + (i % 3) * 40, y: 32 + Math.floor(i / 3) * 14 });
      edges.push({ id: `e-${deptId}-${wfId}`, source: deptId, target: wfId, relationship: "owns" });
    }
    const emp = analysis.employees.find((x) => x.department === d.name);
    if (emp) {
      const empId = `emp-${emp.id}`;
      nodes.push({ id: empId, label: emp.name, type: "employee", x: 18 + (i % 3) * 40, y: 24 + Math.floor(i / 3) * 14 });
      edges.push({ id: `e-${deptId}-${empId}`, source: deptId, target: empId, relationship: "owns" });
    }
  });
  return { nodes, edges };
}

/* ------------------------------------------------------------------ */
/*  Analytics — 4-state metric views                                    */
/* ------------------------------------------------------------------ */

/** A single analytics card with its evidence status (the 4 states). */
export interface AnalyticsMetricView {
  id: string;
  label: string;
  status: DataStatus;
  /** Numeric value — null when unknown or non-numeric. */
  value: number | null;
  /** Display string fallback for non-numeric values (e.g. SLA strings). */
  display?: string;
  prefix: string;
  suffix: string;
  decimals: number;
  confidence: number | null;
  reasoning?: string;
  formula?: string;
  source?: string;
  suggestion: string;
  /** Sparkline series (only when derivable). */
  spark: number[];
}

export interface AnalyticsView {
  metrics: AnalyticsMetricView[];
  weekly: { day: string; hours: number; docs: number }[];
  /** null when the automation rate is not derivable → donut shows "No data". */
  breakdown: { label: string; value: number; color: string }[] | null;
}

function metricView(metric: MetricFact | undefined, patch: Partial<AnalyticsMetricView>): AnalyticsMetricView {
  const isUnknown = metric?.status === "unknown" || !metric;
  return {
    id: patch.id ?? metric?.id ?? "metric",
    label: patch.label ?? metric?.label ?? "Metric",
    status: isUnknown ? "unknown" : (metric!.status as DataStatus),
    value: isUnknown ? null : (metric!.numeric ?? null),
    display: isUnknown ? undefined : (metric!.value ?? undefined),
    prefix: patch.prefix ?? "",
    suffix: patch.suffix ?? "",
    decimals: patch.decimals ?? 0,
    confidence: isUnknown ? null : (metric!.confidence ?? null),
    reasoning: metric?.reasoning,
    formula: metric?.formula,
    source: metric?.source,
    suggestion: metric?.suggestion ?? "Upload more documents",
    spark: patch.spark ?? [],
  };
}

export function analysisToAnalytics(analysis: BusinessAnalysis): AnalyticsView {
  const m = (id: string) => analysis.metrics.find((x) => x.id === id);
  // REAL-DATA-ONLY: never fabricate weekly data — empty stays empty and the
  // page shows "Insufficient data".
  const weekly = analysis.analytics.weekly.length === 7 ? analysis.analytics.weekly : [];

  const metrics: AnalyticsMetricView[] = [
    metricView(m("hoursSaved"), { id: "hours", label: "Hours Saved", suffix: " / week", decimals: 1 }),
    metricView(m("moneySaved"), { id: "money", label: "Money Saved", prefix: "$", suffix: " / month" }),
    {
      id: "documents",
      label: "Documents Processed",
      status: "calculated",
      value: analysis.documents.length,
      prefix: "",
      suffix: "",
      decimals: 0,
      confidence: 0.95,
      suggestion: "Upload more documents",
      spark: [],
    },
    metricView(m("automationRate"), { id: "automation", label: "Automation Rate", suffix: "%" }),
    metricView(m("accuracy"), { id: "accuracy", label: "Accuracy", suffix: "%" }),
    metricView(m("responseTime"), { id: "response", label: "Response Time" }),
  ];

  const automation = m("automationRate");
  const breakdown =
    automation && automation.status !== "unknown" && automation.numeric !== null
      ? (() => {
          const automated = Math.min(95, Math.max(0, automation.numeric!));
          const review = Math.min(30, Math.round((100 - automated) * 0.7));
          const manual = Math.max(0, 100 - automated - review);
          return [
            { label: "Fully automated", value: automated, color: "var(--color-primary)" },
            { label: "Needs review", value: review, color: "var(--color-info)" },
            { label: "Manual", value: manual, color: "var(--color-border)" },
          ];
        })()
      : null;

  return { metrics, weekly, breakdown };
}

/** Highest-value workflows (sorted by automation score × confidence). */
export function topWorkflows(analysis: BusinessAnalysis, count = 5): WorkflowProfile[] {
  return [...analysis.workflows]
    .sort((a, b) => b.automationScore * b.confidence - a.automationScore * a.confidence)
    .slice(0, count);
}

export type { UploadedDocument, ChatMessage };
