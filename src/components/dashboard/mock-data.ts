/**
 * PLACEHOLDER DATA — Sprint 0/1 scope explicitly excludes real ingestion
 * and analysis (see PROGRESS.md). Every value below is realistic,
 * structured mock content — not a fabricated chart or invented metric —
 * so the Dashboard is honest about being a UI shell. Replace with real
 * queries against `documents`, `analytics_events`, etc. once the backend
 * exists (Sprint 2+).
 */

export const mockRecentUploads = [
  {
    id: "1",
    fileName: "Client_Onboarding_SOP.pdf",
    type: "pdf" as const,
    status: "analyzed" as const,
    uploadedAt: "2026-07-28T14:32:00Z",
  },
  {
    id: "2",
    fileName: "Q3_Invoices.xlsx",
    type: "csv" as const,
    status: "indexed" as const,
    uploadedAt: "2026-07-28T11:05:00Z",
  },
  {
    id: "3",
    fileName: "Support_Escalation_Emails.eml",
    type: "email" as const,
    status: "extracting" as const,
    uploadedAt: "2026-07-27T19:47:00Z",
  },
  {
    id: "4",
    fileName: "Warehouse_Floor_Plan.png",
    type: "image" as const,
    status: "failed" as const,
    uploadedAt: "2026-07-27T09:12:00Z",
  },
];

export const mockRecentActivity = [
  {
    id: "1",
    description: "Analysis run completed — 3 new workflows discovered",
    timestamp: "2026-07-28T14:40:00Z",
  },
  {
    id: "2",
    description: "\"Invoice Reconciler\" AI Employee passed simulation",
    timestamp: "2026-07-28T12:15:00Z",
  },
  {
    id: "3",
    description: "Document \"Q3_Invoices.xlsx\" finished indexing",
    timestamp: "2026-07-28T11:20:00Z",
  },
  {
    id: "4",
    description: "You edited the \"Client Success\" department",
    timestamp: "2026-07-27T20:02:00Z",
  },
];

export const mockSuggestedActions = [
  {
    id: "1",
    title: "Review 3 newly discovered workflows",
    description: "ORBIT found recurring patterns worth confirming.",
  },
  {
    id: "2",
    title: "Generate an AI Employee for \"Invoice Reconciliation\"",
    description: "This workflow is confirmed and ready to automate.",
  },
  {
    id: "3",
    title: "Reprocess 1 failed document",
    description: "Warehouse_Floor_Plan.png failed extraction.",
  },
];
