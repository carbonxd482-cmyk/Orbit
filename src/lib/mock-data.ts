/**
 * ORBIT mock data — the app runs without a backend, so this module provides
 * the UI-shell data the pages still need (upload pipeline stages, supported
 * file types, and the AI-employee profile shapes the analysis adapters map
 * into). Pages no longer read fabricated business values from here — business
 * metrics, departments, workflows, employees and analytics all come from the
 * single shared analysis object (see `lib/ai/demo.ts` for the evidence-derived
 * demo analysis and `lib/ai/types.ts` for the credibility model).
 */

import type { AIEmployeeStatus } from "@/types/domain";

/* ------------------------------------------------------------------ */
/*  Fake AI thinking (upload/processing flavor text)                   */
/* ------------------------------------------------------------------ */

export const THINKING_PHRASES = [
  "Understanding your business…",
  "Reading SOP…",
  "Extracting responsibilities…",
  "Finding repetitive work…",
  "Generating AI Employee…",
  "Running simulations…",
  "Done.",
];

/* ------------------------------------------------------------------ */
/*  Uploads                                                            */
/* ------------------------------------------------------------------ */

export type MockFileType = "pdf" | "docx" | "xlsx" | "csv" | "image" | "email";

export interface MockUpload {
  id: string;
  name: string;
  type: MockFileType;
  sizeBytes: number;
  status: "uploading" | "processing" | "complete" | "failed";
  progress: number;
  stageIndex: number;
}

export const SUPPORTED_FILE_TYPES: {
  type: MockFileType;
  label: string;
  extensions: string;
}[] = [
  { type: "pdf", label: "PDF", extensions: ".pdf" },
  { type: "docx", label: "DOCX", extensions: ".docx" },
  { type: "xlsx", label: "XLSX", extensions: ".xlsx" },
  { type: "csv", label: "CSV", extensions: ".csv" },
  { type: "image", label: "Images", extensions: ".png, .jpg" },
  { type: "email", label: "Emails", extensions: ".eml" },
];

export const PROCESSING_STAGES = [
  "Uploading…",
  "Reading…",
  "Understanding…",
  "Building Knowledge Graph…",
  "Discovering Workflows…",
  "Generating AI Employees…",
  "Complete",
];

export interface MockUploadResult {
  documents: number;
  pagesRead: number;
  entities: number;
  workflows: number;
  employeesGenerated: number;
  timeSeconds: number;
  confidence: number;
}

/** Only `timeSeconds` (processing animation duration) is still consumed. */
export const mockUploadResults: MockUploadResult = {
  documents: 4,
  pagesRead: 132,
  entities: 86,
  workflows: 5,
  employeesGenerated: 3,
  timeSeconds: 5,
  confidence: 0.94,
};

/* ------------------------------------------------------------------ */
/*  Org chart shapes (Business Map)                                    */
/* ------------------------------------------------------------------ */

export interface MockWorkflow {
  id: string;
  name: string;
  frequency: string;
  timeSavedPerWeek: string;
  confidence: number;
  steps: string[];
  /** Evidence trail (document + section), when known. */
  evidence?: string;
}

export interface MockDepartment {
  id: string;
  name: string;
  description: string;
  employeeCount: number;
  accent: "primary" | "success" | "info" | "warning";
  workflows: MockWorkflow[];
}

/* ------------------------------------------------------------------ */
/*  AI Employees                                                       */
/* ------------------------------------------------------------------ */

export interface MockSimulationRun {
  id: string;
  date: string;
  verdict: "pass" | "fail" | "needs_review";
  scenarios: number;
  duration: string;
}

export interface MockAIEmployee {
  id: string;
  name: string;
  role: string;
  department: string;
  avatarSeed: string;
  status: AIEmployeeStatus;
  confidence: number; // 0–1
  hoursSavedPerWeek: number;
  costSavedPerMonth: string;
  description: string;
  responsibilities: string[];
  prompt: string;
  tools: string[];
  workflowName: string;
  workflowSteps: string[];
  /** Traceability — the workflow + evidence that generated this employee. */
  reasonForGeneration?: string;
  /** Documents this employee depends on (evidence trail). */
  requiredDocuments?: string[];
  /** Past simulation runs — absent when none have been executed yet. */
  simulationHistory?: MockSimulationRun[];
  /** Measured performance — nullable fields mean "No data available". */
  performance?: {
    accuracy: number | null;
    tasksCompleted: number | null;
    avgResponseMs: number | null;
    uptime: number | null;
    latencyReduction: string | null;
  };
}

/**
 * Reference AI-employee profiles used by the demo engine (`lib/ai/demo.ts`)
 * to build the employee cards for workflows discovered in the sample
 * documents. Only the fields actually present here are used — hours, savings,
 * simulation history and performance are recomputed honestly per workflow.
 */
export const mockAIEmployees: MockAIEmployee[] = [
  {
    id: "invoice-reconciler",
    name: "Invoice Reconciler",
    role: "Finance · Operations",
    department: "Finance",
    avatarSeed: "IN",
    status: "recommended",
    confidence: 0.97,
    hoursSavedPerWeek: 12,
    costSavedPerMonth: "$4,800",
    description:
      "Matches incoming invoices against POs and ledger entries, flags exceptions, and keeps finance close-ready every week.",
    responsibilities: [
      "Match invoice line items to purchase orders",
      "Flag pricing and quantity discrepancies",
      "Post matched entries to the general ledger",
      "Escalate unresolved exceptions to finance",
    ],
    prompt:
      "You are the Invoice Reconciler. For each invoice: extract vendor, amount, and PO number; match against open POs; if confidence > 0.92, post to ledger and notify; otherwise flag for human review with a one-line reason. Never delete a record.",
    tools: ["Ledger API", "PO Database", "PDF Extractor", "Slack Notify"],
    workflowName: "Invoice Reconciliation",
    workflowSteps: [
      "Import Invoice",
      "Match PO",
      "Verify Line Items",
      "Flag Exceptions",
      "Post to Ledger",
    ],
    requiredDocuments: ["Q3_Invoices.xlsx"],
  },
  {
    id: "customer-onboarding",
    name: "Onboarding Assistant",
    role: "HR",
    department: "HR",
    avatarSeed: "CO",
    status: "recommended",
    confidence: 0.94,
    hoursSavedPerWeek: 12,
    costSavedPerMonth: "$3,600",
    description:
      "Turns every new hire into a fully provisioned employee: profile creation, equipment, welcome kit, and sign-offs.",
    responsibilities: [
      "Create the employee profile in HR and payroll systems",
      "Coordinate equipment and access provisioning",
      "Assemble the welcome kit",
      "Schedule intro meetings and chase sign-offs",
    ],
    prompt:
      "You are the Onboarding Assistant. For each new hire: create the profile, coordinate equipment, assemble the welcome kit, schedule intro meetings, and collect sign-offs. Flag anything missing from the onboarding checklist.",
    tools: ["BambooHR", "Payroll System", "Templates", "Calendar"],
    workflowName: "New Hire Onboarding",
    workflowSteps: [
      "Create Profile",
      "Assign Equipment",
      "Send Welcome Kit",
      "Schedule Intro",
      "Collect Sign-offs",
    ],
    requiredDocuments: ["HR_Onboarding.docx"],
  },
  {
    id: "support-agent",
    name: "Support Agent",
    role: "Support",
    department: "Support",
    avatarSeed: "SA",
    status: "recommended",
    confidence: 0.91,
    hoursSavedPerWeek: 12,
    costSavedPerMonth: "$6,200",
    description:
      "First-line triage for every ticket: classifies, routes, drafts responses, and closes resolved issues automatically.",
    responsibilities: [
      "Classify incoming tickets by intent and priority",
      "Draft tailored responses from the knowledge base",
      "Route complex issues to the right specialist",
      "Close tickets once resolution is confirmed",
    ],
    prompt:
      "You are the Support Agent. For each ticket: classify intent, look up similar resolved tickets, draft a response, and route. If a resolution is confirmed by the customer, close the ticket. Never fabricate resolution details.",
    tools: ["Ticket Queue", "Knowledge Base", "Email", "Slack"],
    workflowName: "Support Ticket Triage",
    workflowSteps: [
      "Receive Ticket",
      "Classify",
      "Assign",
      "Respond",
      "Close Ticket",
    ],
    requiredDocuments: ["Support_SOP.pdf"],
  },
];

/* ------------------------------------------------------------------ */
/*  Knowledge Graph                                                    */
/* ------------------------------------------------------------------ */

export interface MockGraphNode {
  id: string;
  label: string;
  type: "department" | "employee" | "document" | "workflow" | "software";
  x: number; // 0–100 (percent of canvas)
  y: number;
}

export interface MockGraphEdge {
  id: string;
  source: string;
  target: string;
  relationship: "reports_to" | "owns" | "contributes_to" | "depends_on";
}

export const GRAPH_NODE_META: Record<
  MockGraphNode["type"],
  { label: string; color: string }
> = {
  department: { label: "Department", color: "var(--color-primary)" },
  employee: { label: "AI Employee", color: "var(--color-success)" },
  document: { label: "Document", color: "var(--color-info)" },
  workflow: { label: "Workflow", color: "var(--color-warning)" },
  software: { label: "Software", color: "oklch(0.68 0.19 285)" },
};
