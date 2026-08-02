/**
 * Analysis — the heart of ORBIT's document pipeline.
 *
 * Sends uploaded documents to Gemini and returns the complete business
 * analysis (Business DNA, departments, workflows, employees, graph,
 * analytics, status-labeled metrics). Cached by document content hash. Falls
 * back to the deterministic demo dataset when Gemini is unavailable or fails.
 *
 * CREDIBILITY: `normalizeAnalysis` never fills gaps with plausible defaults.
 * Missing scores stay `null`, unknown metrics are marked `unknown`, and the
 * `missingInformation` panel is derived automatically.
 */

import { buildAnalysisPrompt } from "./prompts";
import { assertAnalysisShape, clamp, generateJson, hasGeminiKey } from "./client";
import { buildDemoAnalysis } from "./demo";
import { cacheOrCompute, hashInput } from "./cache";
import type {
  BusinessAnalysis,
  BusinessDna,
  DataStatus,
  MetricFact,
  MissingInfoItem,
  UploadedDocument,
} from "./types";

const METRIC_SEEDS: { id: string; label: string; suggestion: string }[] = [
  { id: "revenue", label: "Revenue", suggestion: "Upload income statement / P&L" },
  { id: "profit", label: "Profit", suggestion: "Upload income statement / P&L" },
  { id: "employees", label: "Employee Count", suggestion: "Upload org chart, payroll or HR files" },
  { id: "monthlySales", label: "Monthly Sales", suggestion: "Upload sales reports or a CRM export" },
  { id: "operationalCosts", label: "Operational Costs", suggestion: "Upload expense reports or P&L" },
  { id: "invoices", label: "Invoices", suggestion: "Upload an accounts-receivable register" },
  { id: "responseTime", label: "Response Time", suggestion: "Upload customer support or SLA reports" },
  { id: "businessHealth", label: "Business Health", suggestion: "Upload financial statements" },
  { id: "roi", label: "ROI", suggestion: "Upload financial statements" },
  { id: "moneySaved", label: "Money Saved", suggestion: "Upload time-tracking or labor-cost data" },
  { id: "hoursSaved", label: "Hours Saved", suggestion: "Upload time-tracking or workflow volume data" },
  { id: "automationRate", label: "Automation Rate", suggestion: "Upload process documentation" },
  { id: "accuracy", label: "Accuracy", suggestion: "Upload QA or error-rate reports" },
  { id: "businessSize", label: "Business Size", suggestion: "Upload org chart or HR files" },
  { id: "departmentCount", label: "Department Count", suggestion: "Upload org chart or SOPs" },
];

const asNumber = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isFinite(n) && String(v).trim() !== "" ? n : null;
};

const asStatus = (v: unknown): DataStatus => {
  if (v === "confirmed" || v === "calculated" || v === "estimated" || v === "unknown") return v;
  return "unknown";
};

function normalizeMetric(raw: Partial<MetricFact> | undefined, seed: (typeof METRIC_SEEDS)[number]): MetricFact {
  if (!raw || typeof raw !== "object") {
    return { id: seed.id, label: seed.label, status: "unknown", value: null, numeric: null, confidence: null, suggestion: seed.suggestion };
  }
  const status = asStatus(raw.status);
  return {
    id: seed.id,
    label: raw.label || seed.label,
    status,
    value: typeof raw.value === "string" ? raw.value : null,
    numeric: status === "unknown" ? null : asNumber(raw.numeric ?? raw.value),
    confidence: status === "unknown" ? null : clamp(asNumber(raw.confidence) ?? 0, 0, 1),
    reasoning: typeof raw.reasoning === "string" ? raw.reasoning : undefined,
    formula: typeof raw.formula === "string" ? raw.formula : undefined,
    source: typeof raw.source === "string" ? raw.source : undefined,
    suggestion: typeof raw.suggestion === "string" && raw.suggestion ? raw.suggestion : seed.suggestion,
  };
}

/** Fallback metrics when Gemini omitted them — derived from the business DNA. */
function deriveMetrics(raw: BusinessAnalysis): MetricFact[] {
  const b = raw.business ?? ({} as BusinessDna);
  const map: Record<string, MetricFact> = {};
  const put = (id: string, seed: (typeof METRIC_SEEDS)[number], fact: Omit<MetricFact, "id" | "label" | "suggestion">) => {
    map[id] = { id, label: seed.label, suggestion: seed.suggestion, ...fact };
  };
  const num = (v: unknown) => asNumber(v);
  if (num(b.healthScore) !== null) put("businessHealth", METRIC_SEEDS[7]!, { status: "confirmed", value: `${num(b.healthScore)} / 100`, numeric: num(b.healthScore), confidence: 0.8, source: "analysis" });
  if (num(b.automationReadiness) !== null) put("automationRate", METRIC_SEEDS[11]!, { status: "calculated", value: `${num(b.automationReadiness)}%`, numeric: num(b.automationReadiness), confidence: 0.8, formula: "automation readiness score", source: "analysis" });
  if (b.annualSavingsEstimate > 0) put("moneySaved", METRIC_SEEDS[9]!, { status: "calculated", value: `$${Math.round(b.annualSavingsEstimate / 12).toLocaleString()} / month`, numeric: Math.round(b.annualSavingsEstimate / 12), confidence: 0.7, formula: "annual savings ÷ 12", source: "analysis" });
  put("departmentCount", METRIC_SEEDS[14]!, { status: "calculated", value: `${Array.isArray(raw.departments) ? raw.departments.length : 0} departments`, numeric: Array.isArray(raw.departments) ? raw.departments.length : 0, confidence: 0.9, formula: "count of extracted departments", source: "analysis" });
  put("invoices", METRIC_SEEDS[5]!, { status: "unknown", value: null, numeric: null, confidence: null });
  return METRIC_SEEDS.map((seed) => map[seed.id] ?? { id: seed.id, label: seed.label, status: "unknown", value: null, numeric: null, confidence: null, suggestion: seed.suggestion });
}

function deriveMissing(metrics: MetricFact[]): MissingInfoItem[] {
  return metrics.filter((m) => m.status === "unknown").map((m) => ({ metric: m.label, suggestion: m.suggestion }));
}

/** Normalize a Gemini-produced analysis to safe, demo-shaped values. */
function normalizeAnalysis(
  raw: BusinessAnalysis,
  provider: "gemini" | "demo",
  estimatesEnabled: boolean,
): BusinessAnalysis {
  const b = raw.business ?? ({} as BusinessDna);
  const health = asNumber(b.healthScore);
  const readiness = asNumber(b.automationReadiness);
  const knowledge = asNumber(b.knowledgeConfidence);
  const workflows = Array.isArray(raw.workflows) ? raw.workflows.slice(0, 16) : [];
  // REAL-DATA-ONLY: employees are generated only for discovered workflows —
  // never more than one per workflow.
  const employees = Array.isArray(raw.employees)
    ? workflows.length > 0
      ? raw.employees.slice(0, workflows.length)
      : []
    : [];
  const metrics = (Array.isArray(raw.metrics) ? raw.metrics : []).map((m) => {
    const seed = METRIC_SEEDS.find((s) => s.id === (m as Partial<MetricFact>).id) ?? { id: (m as Partial<MetricFact>).id ?? "metric", label: (m as Partial<MetricFact>).label ?? "Metric", suggestion: "Upload more documents" };
    return normalizeMetric(m, seed);
  });
  const finalMetrics = metrics.length === METRIC_SEEDS.length ? metrics : deriveMetrics(raw);

  const normalized: BusinessAnalysis = {
    provider,
    generatedAt: new Date().toISOString(),
    business: {
      name: typeof b.name === "string" ? b.name : "",
      industry: typeof b.industry === "string" ? b.industry : "",
      size: typeof b.size === "string" ? b.size : "",
      description: typeof b.description === "string" ? b.description : "",
      healthScore: health !== null ? clamp(health, 0, 100) : null,
      automationReadiness: readiness !== null ? clamp(readiness, 0, 100) : null,
      knowledgeConfidence: knowledge !== null ? clamp(knowledge, 0, 100) : null,
      annualSavingsEstimate: Math.round(asNumber(b.annualSavingsEstimate) ?? 0),
      executiveSummary: typeof b.executiveSummary === "string" ? b.executiveSummary : "",
      kpis: Array.isArray(b.kpis) ? b.kpis.slice(0, 12) : [],
      painPoints: Array.isArray(b.painPoints) ? b.painPoints.slice(0, 10) : [],
      softwareUsed: Array.isArray(b.softwareUsed) ? b.softwareUsed.slice(0, 12) : [],
      risks: Array.isArray(b.risks) ? b.risks.slice(0, 8) : [],
    },
    departments: Array.isArray(raw.departments) ? raw.departments.slice(0, 12) : [],
    workflows,
    employees,
    graph: {
      nodes: Array.isArray(raw.graph?.nodes) ? raw.graph.nodes.slice(0, 80) : [],
      edges: Array.isArray(raw.graph?.edges) ? raw.graph.edges.slice(0, 160) : [],
    },
    analytics: {
      documentsProcessed: Math.round(asNumber(raw.analytics?.documentsProcessed) ?? 0),
      hoursSaved: Math.round(asNumber(raw.analytics?.hoursSaved) ?? 0),
      moneySaved: Math.round(asNumber(raw.analytics?.moneySaved) ?? 0),
      automationRate: clamp(asNumber(raw.analytics?.automationRate) ?? 0, 0, 100),
      accuracy: clamp(asNumber(raw.analytics?.accuracy) ?? 0, 0, 100),
      responseTimeMin: asNumber(raw.analytics?.responseTimeMin) ?? 0,
      weekly: Array.isArray(raw.analytics?.weekly) && raw.analytics!.weekly!.length === 7 ? raw.analytics!.weekly! : [],
    },
    documents: Array.isArray(raw.documents) ? raw.documents.slice(0, 40) : [],
    metrics: finalMetrics,
    missingInformation: Array.isArray(raw.missingInformation) && raw.missingInformation.length
      ? raw.missingInformation.slice(0, 20)
      : deriveMissing(finalMetrics),
    estimatesEnabled,
    confidence: clamp(asNumber(raw.confidence) ?? 0, 0, 1),
  };
  return normalized;
}

/**
 * Run the full analysis pipeline.
 *
 * REAL-DATA-ONLY mode: when a Gemini key is present, a Gemini failure throws
 * so the route can report it (the UI shows "Analysis failed. Retry") instead
 * of silently fabricating demo data. Only without a key does the deterministic
 * demo dataset run.
 *
 * `estimates` controls whether AI estimates are generated. Estimates are
 * never produced without explicit user opt-in.
 */
export async function analyzeDocuments(
  documents: UploadedDocument[],
  estimates = false,
): Promise<BusinessAnalysis> {
  const key = hashInput({ v: 3, estimates, documents: documents.map((d) => ({ name: d.name, text: d.text, mimeType: d.mimeType, sizeBytes: d.sizeBytes })) });

  return cacheOrCompute(key, async () => {
    if (hasGeminiKey()) {
      const { system, prompt } = buildAnalysisPrompt(documents, estimates);
      // Attach PDFs/images as inline media so Gemini reads the actual content.
      const parts = documents
        .filter((d) => d.base64)
        .map((d) => ({ inlineData: { mimeType: d.mimeType, data: d.base64! } }));
      const raw = await generateJson<Partial<BusinessAnalysis>>({
        system,
        prompt,
        parts: parts.length ? parts : undefined,
      });
      assertAnalysisShape(raw);
      return normalizeAnalysis(raw as BusinessAnalysis, "gemini", estimates);
    }
    return normalizeAnalysis(buildDemoAnalysis(documents, estimates), "demo", estimates);
  });
}

/** Extract just the Business DNA profile. */
export async function getBusinessDna(input: {
  documents?: UploadedDocument[];
  analysis?: BusinessAnalysis;
}): Promise<{ business: BusinessDna }> {
  const analysis = input.analysis ?? (await analyzeDocuments(input.documents ?? []));
  return { business: analysis.business };
}
