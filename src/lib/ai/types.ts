/**
 * Shared types for the ORBIT AI service layer.
 *
 * These are the wire types exchanged between the API routes and the Gemini
 * client (or the deterministic demo fallback). Pages never import this file
 * directly — they consume the analysis through `@/lib/orbit-client`.
 *
 * CREDIBILITY MODEL: every value shown anywhere in the product carries one of
 * four evidence statuses — `confirmed` (extracted from documents),
 * `calculated` (derived from extracted data), `estimated` (AI estimate, only
 * when the user enabled estimates) or `unknown` (displayed as "No data
 * available"). Nothing is ever invented silently.
 */

import type { AIEmployeeStatus } from "@/types/domain";

export type AIProvider = "gemini" | "demo";

/**
 * Evidence status of a value. The product never shows an unsupported number:
 * - `confirmed`  → directly extracted from an uploaded document.
 * - `calculated` → derived from confirmed data (formula shown).
 * - `estimated`  → AI estimate, ONLY when the user enabled estimates.
 * - `unknown`    → cannot be determined → "No data available".
 */
export type DataStatus = "confirmed" | "calculated" | "estimated" | "unknown";

/**
 * A single business metric displayed with its evidence trail. This is the
 * canonical credibility unit: pages render the 4 states from `status`.
 */
export interface MetricFact {
  /** Stable slug, e.g. "revenue". */
  id: string;
  /** Human label, e.g. "Monthly Revenue". */
  label: string;
  status: DataStatus;
  /** Display-ready value — null when status is "unknown". */
  value: string | null;
  /** Numeric form (for charts / aggregation), when available. */
  numeric: number | null;
  /** 0–1 evidence confidence, null when unknown. */
  confidence: number | null;
  /** Why this value is what it is (estimates & calculations). */
  reasoning?: string;
  /** How it was derived (calculations). */
  formula?: string;
  /** Supporting document(s) for confirmed/calculated values. */
  source?: string;
  /** What document to upload to fill this gap. */
  suggestion: string;
}

/** An entry in the "Missing Business Information" panel. */
export interface MissingInfoItem {
  /** Metric name, e.g. "Revenue". */
  metric: string;
  /** Which document to upload to improve the analysis. */
  suggestion: string;
}

/** A document that was uploaded and is ready for analysis. */
export interface UploadedDocument {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  /** Extracted plain text (txt/csv/eml/docx/xlsx). */
  text?: string;
  /** Inline base64 payload (pdf/images — read directly by Gemini). */
  base64?: string;
  pages?: number;
}

export interface DepartmentProfile {
  id: string;
  name: string;
  description: string;
  employeeCount: number;
  responsibilities: string[];
  painPoints: string[];
  software: string[];
}

export interface WorkflowProfile {
  id: string;
  name: string;
  description: string;
  department: string;
  trigger: string;
  steps: string[];
  frequency: string;
  difficulty: "low" | "medium" | "high";
  businessImpact: string;
  estimatedHoursPerWeek: number;
  estimatedSavingsPerYear: number;
  automationScore: number; // 0–100
  confidence: number; // 0–1
  /** Name of the uploaded document that supports this workflow. */
  sourceDocument?: string;
  /** Role/owner mentioned in the documents, if any. */
  responsibleRole?: string;
  /**
   * Evidence trail: document + page/section + supporting detail, e.g.
   * "Support_SOP.pdf — §2 Ticket Lifecycle — 120 tickets/week, 4h SLA".
   */
  evidence?: string;
}

export interface EmployeeProfile {
  id: string;
  name: string;
  role: string;
  department: string;
  mission: string;
  avatarSeed: string;
  status: AIEmployeeStatus;
  confidence: number; // 0–1
  hoursSavedPerWeek: number;
  monthlySavings: number; // USD
  responsibilities: string[];
  tools: string[];
  input: string;
  output: string;
  successMetrics: string[];
  workflowName: string;
  workflowSteps: string[];
  /** The workflow + document evidence that led to this employee's creation. */
  reasonForGeneration?: string;
  /** Documents this employee depends on. */
  requiredDocuments?: string[];
}

export type GraphNodeType = "department" | "employee" | "document" | "workflow" | "software";

export interface GraphNodeData {
  id: string;
  label: string;
  type: GraphNodeType;
  x: number; // 0–100
  y: number; // 0–100
}

export type GraphRelationship = "reports_to" | "owns" | "contributes_to" | "depends_on";

export interface GraphEdgeData {
  id: string;
  source: string;
  target: string;
  relationship: GraphRelationship;
}

export interface KpiMetric {
  label: string;
  value: string;
}

export interface BusinessRisk {
  title: string;
  severity: "low" | "medium" | "high";
  description: string;
}

/** The complete company profile — "Business DNA". */
export interface BusinessDna {
  name: string;
  industry: string;
  size: string;
  description: string;
  /** 0–100, null when not supported by documents. */
  healthScore: number | null;
  /** 0–100, null when not supported by documents. */
  automationReadiness: number | null;
  /** 0–100, null when not supported by documents. */
  knowledgeConfidence: number | null;
  /** USD — 0 means "no estimate available". */
  annualSavingsEstimate: number;
  executiveSummary: string;
  kpis: KpiMetric[];
  painPoints: string[];
  softwareUsed: string[];
  risks: BusinessRisk[];
}

export interface AnalysisAnalytics {
  documentsProcessed: number;
  hoursSaved: number;
  moneySaved: number;
  automationRate: number; // 0–100
  accuracy: number; // 0–100
  responseTimeMin: number;
  weekly: { day: string; hours: number; docs: number }[];
}

export interface BusinessAnalysis {
  provider: AIProvider;
  generatedAt: string;
  business: BusinessDna;
  departments: DepartmentProfile[];
  workflows: WorkflowProfile[];
  employees: EmployeeProfile[];
  graph: { nodes: GraphNodeData[]; edges: GraphEdgeData[] };
  analytics: AnalysisAnalytics;
  documents: { name: string; type: string; pages: number; entities: number; confidence: number }[];
  /** The canonical, status-labeled business metrics (single source of truth). */
  metrics: MetricFact[];
  /** Auto-derived from `metrics` — everything that could not be determined. */
  missingInformation: MissingInfoItem[];
  /** Whether AI estimates were generated (never without explicit user opt-in). */
  estimatesEnabled: boolean;
  confidence: number; // 0–1
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface SimulationStepData {
  id: string;
  label: string;
  detail: string;
  kind: "reasoning" | "tool_call" | "output" | "system";
  latencyMs: number;
  durationMs: number;
}

export interface SimulationResult {
  workflow: string;
  scenario: string;
  steps: SimulationStepData[];
  executionTime: string;
  hoursSaved: number;
  moneySaved: number;
  risk: "low" | "medium" | "high";
  confidence: number; // 0–1
}

/** A single claim inside the executive report, with its evidence status. */
export interface ReportClaim {
  claim: string;
  /** Supporting document (confirmed facts). */
  source?: string;
  /** Derivation formula (calculated insights). */
  formula?: string;
  /** Rationale (AI estimates). */
  reasoning?: string;
  /** 0–1 evidence confidence. */
  confidence?: number;
}

export interface ExecutiveReportData {
  business: BusinessDna;
  /** Directly extracted from documents. */
  confirmedFacts: ReportClaim[];
  /** Derived from extracted data (formulas shown). */
  calculatedInsights: ReportClaim[];
  /** AI estimates — only present when the user enabled estimates. */
  aiEstimates: ReportClaim[];
  /** What the analysis could not determine, with guidance. */
  missingInformation: MissingInfoItem[];
  businessRisks: BusinessRisk[];
  workflows: { name: string; department: string; impact: string; automationScore: number; source: string }[];
  departments: string[];
  employees: string[];
  savings: number; // 0 = no estimate available
  recommendations: string[];
  priorityMatrix: { quadrant: string; item: string }[];
  roadmap: { phase: string; weeks: string; items: string[] }[];
}

/** Normalized response envelope from every ORBIT AI route. */
export interface ApiResponse<T> {
  ok: boolean;
  provider: AIProvider;
  data?: T;
  error?: string;
}
