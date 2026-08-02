/**
 * Domain types for product areas that don't have a backend yet
 * (Business Map, AI Employees, Simulation). Defined now, ahead of the
 * schema, so that:
 *
 *   1. Placeholder/mock data used in this sprint's UI is type-checked
 *      against the exact shape the real API will eventually return
 *      (per PRD Sections 13.8–13.19), so pages don't need reshaping
 *      later — only the data source changes from mock to live.
 *   2. Every component built against these types keeps working unmodified
 *      once Sprint 2+ wires them to real Supabase tables and Gemini output.
 */

export type NodeType = "department" | "role" | "responsibility";

export interface GraphNode {
  id: string;
  type: NodeType;
  label: string;
  description: string | null;
  confidenceScore: number | null; // 0–1, null once user-edited
  isUserAuthoritative: boolean;
  workflowCount: number;
  aiEmployeeCount: number;
}

export type RelationshipType =
  | "owns"
  | "reports_to"
  | "contributes_to"
  | "depends_on";

export interface GraphEdge {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  relationship: RelationshipType;
}

export type WorkflowStatus = "discovered" | "confirmed" | "dismissed";

export interface WorkflowStep {
  id: string;
  order: number;
  description: string;
  actorHint: string | null;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  departmentId: string | null;
  departmentLabel: string | null;
  estimatedFrequency: string | null;
  estimatedTimeCostMinutes: number | null;
  confidenceScore: number | null;
  status: WorkflowStatus;
  steps: WorkflowStep[];
  sourceDocumentCount: number;
}

export type AIEmployeeStatus =
  | "recommended"
  | "draft"
  | "simulating"
  | "needs_review"
  | "deployed"
  | "paused";

export interface AIEmployeeCapability {
  id: string;
  label: string;
  integrationRequired: string | null;
  isGranted: boolean;
}

export interface AIEmployee {
  id: string;
  name: string;
  role: string;
  avatarSeed: string;
  description: string;
  status: AIEmployeeStatus;
  workflowId: string | null;
  workflowName: string | null;
  departmentLabel: string | null;
  capabilities: AIEmployeeCapability[];
  tasksCompleted: number;
  lastActiveAt: string | null;
}

export type SimulationVerdict = "pass" | "fail" | "needs_review";

export interface SimulationStep {
  id: string;
  order: number;
  label: string;
  detail: string;
  timestamp: string;
  kind: "reasoning" | "tool_call" | "output" | "system";
}

export interface SimulationScenario {
  id: string;
  title: string;
  sourceType: "historical" | "synthetic";
  verdict: SimulationVerdict | "pending";
  steps: SimulationStep[];
}

export interface SimulationRun {
  id: string;
  aiEmployeeId: string;
  aiEmployeeName: string;
  status: "running" | "completed";
  overallVerdict: SimulationVerdict | null;
  scenarios: SimulationScenario[];
  startedAt: string;
  completedAt: string | null;
}

export type DocumentStatus =
  | "queued"
  | "extracting"
  | "indexed"
  | "analyzed"
  | "failed";

export interface UploadFileItem {
  id: string;
  file: File;
  status: DocumentStatus | "uploading";
  progress: number; // 0–100, client-side only in this sprint
  errorMessage: string | null;
}
