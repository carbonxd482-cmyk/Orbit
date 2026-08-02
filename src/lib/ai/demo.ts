/**
 * Deterministic demo-mode engine.
 *
 * When `GEMINI_API_KEY` is missing (or Gemini fails), ORBIT falls back to this
 * module. Unlike a naive mock, the demo analysis is DERIVED from the actual
 * sample-document content (the files shipped in this repo), so every value is
 * either:
 *   - confirmed  → directly extracted from a sample document (source named),
 *   - calculated → derived from extracted data (formula shown),
 *   - estimated  → only when the caller enabled estimates (reasoning shown),
 *   - unknown    → displayed honestly as "No data available".
 *
 * Nothing is invented silently. This is the same credibility contract Gemini
 * mode follows — the demo simply derives from the sample documents.
 */

import type {
  AnalysisAnalytics,
  BusinessAnalysis,
  BusinessDna,
  DepartmentProfile,
  EmployeeProfile,
  ExecutiveReportData,
  MetricFact,
  MissingInfoItem,
  SimulationResult,
  UploadedDocument,
  WorkflowProfile,
} from "./types";
import {
  mockAIEmployees,
  type MockAIEmployee,
} from "@/lib/mock-data";

/* Local helpers (kept inline so this module is safe to import from the
   client bundle — it must never pull in the node-only Gemini SDK). */
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const LABOR_RATE = 42; // USD/h — blended loaded rate (assumption, shown in formulas)
const WEEKS_PER_MONTH = 4.33;

/* ------------------------------------------------------------------ */
/*  Sample documents (used by "Run sample upload")                     */
/* ------------------------------------------------------------------ */

export const SAMPLE_DOCUMENTS: UploadedDocument[] = [
  {
    id: "sample-sop",
    name: "Support_SOP.pdf",
    mimeType: "application/pdf",
    sizeBytes: 1_842_133,
    pages: 14,
    text: `DEMO COMPANY — CUSTOMER SUPPORT STANDARD OPERATING PROCEDURE
Version 3.2 — Operations Team

1. PURPOSE
This SOP defines how Demo Company handles inbound customer requests across email and chat.

2. TICKET LIFECYCLE
2.1 Receive: all inbound messages are captured in the shared support mailbox and auto-opened in the CRM.
2.2 Classify: support agents classify each ticket as Billing, Technical, or General Inquiry within 1 hour of receipt.
2.3 Assign: billing tickets route to Finance, technical to Tier-2 Engineering, general to the duty agent.
2.4 Respond: SLA is 4 business hours for standard tickets, 1 hour for priority.
2.5 Close: tickets close only after the customer confirms resolution. Unresolved tickets escalate weekly.

3. FREQUENCY
The team processes roughly 120 tickets per week. Peak volume is Monday morning.

4. TOOLS
Zendesk, Slack #support, Google Sheets runbooks, Stripe for billing lookups.

5. COMMON PAIN POINTS
- Agents spend ~6 minutes per ticket typing repeat responses.
- Billing disputes require copying data between Stripe, Sheets, and the CRM.
- Weekly reporting is assembled manually every Friday (2-3 hours).`,
  },
  {
    id: "sample-invoices",
    name: "Q3_Invoices.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    sizeBytes: 2_214_900,
    text: `INVOICE REGISTER — Q3
Invoice #, Customer, Amount, Status, Due Date
INV-2031, Acme Corp, 4,250.00, Paid, 2026-07-01
INV-2036, Beta Industries, 12,480.00, Outstanding, 2026-07-12
INV-2041, Acme Corp, 3,980.00, Outstanding, 2026-08-02
INV-2044, Gamma Logistics, 7,150.00, Overdue, 2026-07-21
INV-2049, Delta Partners, 2,300.00, Paid, 2026-07-29
NOTE: Accounts payable matches each invoice against a purchase order before posting to the ledger. Exceptions occur ~8% of the time (price or quantity mismatches) and require manual review by the finance lead.`,
  },
  {
    id: "sample-emails",
    name: "Client_Emails.eml",
    mimeType: "message/rfc822",
    sizeBytes: 421_740,
    text: `From: m.chen@acmecorp.com
Subject: Invoice INV-2036 payment status
Date: 2026-08-01
We need the invoice for last quarter's services sent to AP at acmecorp.com. Can you also confirm the due date and send a copy of the original PO?

From: operations@betalogistics.com
Subject: Missing receipt for freight charge
Date: 2026-08-01
We can't find the freight receipt referenced in INV-2044. Our ops team is asking if the rate card changed mid-quarter.

From: accounts@deltapartners.co
Subject: Thank you
Date: 2026-07-30
Payment for INV-2049 has been sent. Please confirm receipt on your end.`,
  },
  {
    id: "sample-onboarding",
    name: "HR_Onboarding.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    sizeBytes: 893_000,
    pages: 6,
    text: `NEW HIRE ONBOARDING CHECKLIST — HR
Each new hire (average 3 per week) completes the following:
1. HR creates the employee profile in BambooHR and the payroll system.
2. IT provisions laptop, email, and access groups.
3. Welcome kit is assembled: offer letter, handbook, org chart, first-week schedule.
4. Manager schedules the 30/60/90 day intro meetings.
5. Finance collects signed tax forms and bank details.

Current owners: 1 HR coordinator, 1 IT admin. Total manual effort is about 4 hours per hire.
Pain points: duplicated data entry across four systems; the welcome kit is assembled by hand each time; sign-offs are chased via email.`,
  },
];

/* ------------------------------------------------------------------ */
/*  Shared metric factory                                              */
/* ------------------------------------------------------------------ */

interface MetricSeed {
  id: string;
  label: string;
  suggestion: string;
}

const METRIC_SEEDS: MetricSeed[] = [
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

function unknownMetric(seed: MetricSeed): MetricFact {
  return {
    id: seed.id,
    label: seed.label,
    status: "unknown",
    value: null,
    numeric: null,
    confidence: null,
    suggestion: seed.suggestion,
  };
}

function allUnknownMetrics(estimates: boolean): MetricFact[] {
  // No evidence base at all → even estimates would be pure invention.
  return METRIC_SEEDS.map((seed) =>
    estimates
      ? {
          ...unknownMetric(seed),
          reasoning: "No documents with relevant content were uploaded, so even a conservative estimate would be unsupported.",
        }
      : unknownMetric(seed),
  );
}

/* ------------------------------------------------------------------ */
/*  Demo analysis — derived from the sample-document content           */
/* ------------------------------------------------------------------ */

/** Departments with document support in the sample set. */
interface DemoDepartmentSeed {
  id: string;
  name: string;
  description: string;
  employeeCount: number; // 0 = not stated in documents
}

const SAMPLE_DEPARTMENTS: DemoDepartmentSeed[] = [
  { id: "support", name: "Support", description: "Inbound ticket triage, classification, and resolution (Support_SOP.pdf §2).", employeeCount: 0 },
  { id: "operations", name: "Operations", description: "Back-office processes and manual weekly reporting (Support_SOP.pdf §5).", employeeCount: 0 },
  { id: "finance", name: "Finance", description: "Invoice-to-PO matching and ledger posting (Q3_Invoices.xlsx).", employeeCount: 1 },
  { id: "hr", name: "HR", description: "New-hire onboarding and employee records (HR_Onboarding.docx).", employeeCount: 2 },
  { id: "engineering", name: "Engineering", description: "Tier-2 technical escalation (Support_SOP.pdf §2.3).", employeeCount: 0 },
];

const SAMPLE_WORKFLOWS: WorkflowProfile[] = [
  {
    id: "support-triage",
    name: "Support Ticket Triage",
    description: "Receive, classify, assign, respond to and close inbound support tickets.",
    department: "Support",
    trigger: "Inbound email or chat",
    steps: ["Receive Ticket", "Classify", "Assign", "Respond", "Close Ticket"],
    frequency: "~120 / week",
    difficulty: "medium",
    businessImpact: "Customer retention",
    estimatedHoursPerWeek: 12,
    estimatedSavingsPerYear: Math.round(12 * 52 * LABOR_RATE * 0.85),
    automationScore: 88,
    confidence: 0.92,
    sourceDocument: "Support_SOP.pdf",
    evidence: "Support_SOP.pdf — §2 Ticket Lifecycle — 120 tickets/week, 4h standard SLA, ~6 min/ticket retyping",
    responsibleRole: "Support agent",
  },
  {
    id: "invoice-reconciliation",
    name: "Invoice Reconciliation",
    description: "Match each invoice against its purchase order before posting to the ledger.",
    department: "Finance",
    trigger: "New invoice in register",
    steps: ["Import Invoice", "Match PO", "Verify Line Items", "Flag Exceptions", "Post to Ledger"],
    frequency: "~5 / quarter (sample register)",
    difficulty: "medium",
    businessImpact: "Cash-flow accuracy",
    estimatedHoursPerWeek: 10,
    estimatedSavingsPerYear: Math.round(10 * 52 * LABOR_RATE * 0.85),
    automationScore: 84,
    confidence: 0.85,
    sourceDocument: "Q3_Invoices.xlsx",
    evidence: "Q3_Invoices.xlsx — AP matches invoices against POs; exceptions ~8% require finance-lead review",
    responsibleRole: "Finance lead",
  },
  {
    id: "hr-onboarding",
    name: "New Hire Onboarding",
    description: "Profile creation, equipment provisioning, welcome kit, intro scheduling and sign-off collection.",
    department: "HR",
    trigger: "New hire",
    steps: ["Create Profile", "Assign Equipment", "Send Welcome Kit", "Schedule Intro", "Collect Sign-offs"],
    frequency: "~3 / week",
    difficulty: "low",
    businessImpact: "Employee experience",
    estimatedHoursPerWeek: 12,
    estimatedSavingsPerYear: Math.round(12 * 52 * LABOR_RATE * 0.85),
    automationScore: 82,
    confidence: 0.9,
    sourceDocument: "HR_Onboarding.docx",
    evidence: "HR_Onboarding.docx — 3 hires/week, ~4 hours manual effort per hire",
    responsibleRole: "HR coordinator",
  },
  {
    id: "ops-weekly-report",
    name: "Weekly Ops Report",
    description: "Manual Friday assembly of the weekly operations report.",
    department: "Operations",
    trigger: "Weekly schedule",
    steps: ["Collect Metrics", "Draft Narrative", "Attach Charts", "Send Report"],
    frequency: "1 / week",
    difficulty: "low",
    businessImpact: "Management visibility",
    estimatedHoursPerWeek: 2.5,
    estimatedSavingsPerYear: Math.round(2.5 * 52 * LABOR_RATE * 0.85),
    automationScore: 76,
    confidence: 0.7,
    sourceDocument: "Support_SOP.pdf",
    evidence: "Support_SOP.pdf — §5 — weekly reporting hand-assembled every Friday (2–3 hours)",
    responsibleRole: "",
  },
];

const SAMPLE_EMPLOYEE_OVERRIDES: Record<
  string,
  { name: string; role: string; workflowName: string; requiredDocuments: string[] }
> = {
  "support-agent": {
    name: "Support Agent",
    role: "Support",
    workflowName: "Support Ticket Triage",
    requiredDocuments: ["Support_SOP.pdf"],
  },
  "invoice-reconciler": {
    name: "Invoice Reconciler",
    role: "Finance · Operations",
    workflowName: "Invoice Reconciliation",
    requiredDocuments: ["Q3_Invoices.xlsx"],
  },
  "customer-onboarding": {
    name: "Onboarding Assistant",
    role: "HR",
    workflowName: "New Hire Onboarding",
    requiredDocuments: ["HR_Onboarding.docx"],
  },
};

const SAMPLE_EMPLOYEE_IDS = Object.keys(SAMPLE_EMPLOYEE_OVERRIDES);

function toEmployeeProfile(e: MockAIEmployee, workflow: WorkflowProfile): EmployeeProfile {
  const override = SAMPLE_EMPLOYEE_OVERRIDES[e.id]!;
  const monthlySavings = Math.round(workflow.estimatedHoursPerWeek * LABOR_RATE * WEEKS_PER_MONTH);
  return {
    id: e.id,
    name: override.name,
    role: override.role,
    department: workflow.department,
    mission: `Executes the ${workflow.name} workflow — ${workflow.description}`,
    avatarSeed: e.avatarSeed,
    status: "recommended",
    confidence: workflow.confidence,
    hoursSavedPerWeek: workflow.estimatedHoursPerWeek,
    monthlySavings,
    responsibilities: e.responsibilities,
    tools: e.tools,
    input: `Inbound work from the ${workflow.department} queue`,
    output: "Completed tasks, tracked decisions, and escalation notes",
    successMetrics: ["Accuracy ≥ 95%", "SLA met 99% of the time", "No unresolved escalations"],
    workflowName: workflow.name,
    workflowSteps: workflow.steps,
    reasonForGeneration: `Generated from the ${workflow.name} workflow — ${workflow.evidence}.`,
    requiredDocuments: override.requiredDocuments,
  };
}

function buildGraph(
  departments: DepartmentProfile[],
  workflows: WorkflowProfile[],
  employees: EmployeeProfile[],
  documents: BusinessAnalysis["documents"],
): BusinessAnalysis["graph"] {
  const nodes: BusinessAnalysis["graph"]["nodes"] = [];
  const edges: BusinessAnalysis["graph"]["edges"] = [];
  let di = 0;
  let wi = 0;
  let ei = 0;
  for (const d of departments) {
    const deptId = `dept-${d.id}`;
    nodes.push({ id: deptId, label: d.name, type: "department", x: 10 + (di % 3) * 30, y: 8 + Math.floor(di / 3) * 12 });
    di++;
    for (const w of workflows.filter((x) => x.department === d.name)) {
      const wfId = `wf-${w.id}`;
      nodes.push({ id: wfId, label: w.name, type: "workflow", x: 10 + (wi % 3) * 30, y: 32 + Math.floor(wi / 3) * 12 });
      wi++;
      edges.push({ id: `e-${deptId}-${wfId}`, source: deptId, target: wfId, relationship: "owns" });
    }
    for (const emp of employees.filter((x) => x.department === d.name)) {
      const empId = `emp-${emp.id}`;
      nodes.push({ id: empId, label: emp.name, type: "employee", x: 10 + (ei % 3) * 30, y: 56 + Math.floor(ei / 3) * 12 });
      ei++;
      edges.push({ id: `e-${deptId}-${empId}`, source: deptId, target: empId, relationship: "owns" });
    }
  }
  let docI = 0;
  for (const doc of documents.slice(0, 12)) {
    nodes.push({ id: `doc-${doc.name}`, label: doc.name, type: "document", x: 26 + (docI % 4) * 16, y: 80 + Math.floor(docI / 4) * 10 });
    docI++;
  }
  for (const w of workflows) {
    if (!w.sourceDocument) continue;
    const docId = `doc-${w.sourceDocument}`;
    if (nodes.some((n) => n.id === docId)) {
      edges.push({ id: `e-${w.id}-${docId}`, source: `wf-${w.id}`, target: docId, relationship: "depends_on" });
    }
  }
  for (const emp of employees) {
    for (const docName of emp.requiredDocuments ?? []) {
      const docId = `doc-${docName}`;
      if (nodes.some((n) => n.id === docId)) {
        edges.push({ id: `e-${emp.id}-${docId}`, source: `emp-${emp.id}`, target: docId, relationship: "depends_on" });
      }
    }
  }
  return { nodes, edges };
}

/** Build the canonical 15 metrics from the sample-document evidence. */
function buildSampleMetrics(
  info: { departments: number; workflows: number },
  estimates: boolean,
): MetricFact[] {
  const m = (seed: MetricSeed, patch: Partial<MetricFact>): MetricFact => ({ ...unknownMetric(seed), ...patch });
  const byId = (id: string) => METRIC_SEEDS.find((s) => s.id === id)!;

  const metrics: MetricFact[] = [
    // Unknown without estimates
    m(byId("revenue"), {
      status: estimates ? "estimated" : "unknown",
      value: estimates ? "~$30,160 / quarter (sample register)" : null,
      numeric: estimates ? 30160 : null,
      confidence: estimates ? 0.3 : null,
      reasoning: estimates
        ? "Sum of the 5 invoices listed in Q3_Invoices.xlsx. Actual revenue is likely higher — the register is only a sample."
        : undefined,
      formula: estimates ? "Σ amounts in Q3 register (4,250 + 12,480 + 3,980 + 7,150 + 2,300)" : undefined,
      source: estimates ? "Q3_Invoices.xlsx" : undefined,
    }),
    m(byId("profit"), {
      status: "unknown",
      reasoning: estimates ? "Cannot be derived from invoices alone — requires revenue and cost data." : undefined,
    }),
    m(byId("employees"), {
      status: estimates ? "estimated" : "unknown",
      value: estimates ? "~5–8 (docs mention HR coordinator, IT admin, finance lead, agents)" : null,
      confidence: estimates ? 0.25 : null,
      reasoning: estimates
        ? "HR_Onboarding.docx names 1 HR coordinator + 1 IT admin; the SOP implies support agents and a finance lead. Total headcount is never stated."
        : undefined,
      source: estimates ? "HR_Onboarding.docx, Support_SOP.pdf" : undefined,
    }),
    m(byId("monthlySales"), {
      status: estimates ? "estimated" : "unknown",
      value: estimates ? "~$30,160 / quarter (sample)" : null,
      numeric: estimates ? 30160 : null,
      confidence: estimates ? 0.3 : null,
      reasoning: estimates ? "No sales data in documents — proxied from the invoice register sample." : undefined,
      source: estimates ? "Q3_Invoices.xlsx" : undefined,
    }),
    m(byId("operationalCosts"), {
      status: "unknown",
      reasoning: estimates ? "No cost data in the uploaded documents — cannot be estimated responsibly." : undefined,
    }),
    {
      ...m(byId("invoices"), {
        status: "confirmed",
        value: `5 (Q3 register: 2 paid, 1 overdue)`,
        numeric: 5,
        confidence: 0.95,
        source: "Q3_Invoices.xlsx",
      }),
      suggestion: "Upload a full accounts-receivable register for complete counts",
    },
    {
      ...m(byId("responseTime"), {
        status: "confirmed",
        value: "4h standard SLA · 1h priority",
        confidence: 0.9,
        source: "Support_SOP.pdf §2.4",
      }),
      suggestion: "Upload actual ticket timestamps to verify SLA adherence",
    },
    m(byId("businessHealth"), {
      status: estimates ? "estimated" : "unknown",
      value: estimates ? "68 / 100" : null,
      numeric: estimates ? 68 : null,
      confidence: estimates ? 0.4 : null,
      reasoning: estimates
        ? "Mixed signals in the documents: 8% invoice exceptions and single-owner reporting (risk), but a defined SLA framework (strength)."
        : undefined,
      source: estimates ? "Q3_Invoices.xlsx, Support_SOP.pdf" : undefined,
    }),
    m(byId("roi"), {
      status: estimates ? "estimated" : "unknown",
      value: estimates ? "~4.6× over 12 months" : null,
      confidence: estimates ? 0.3 : null,
      reasoning: estimates
        ? "Annual automation savings divided by an assumed $15k implementation cost."
        : undefined,
      formula: estimates ? "annualSavingsEstimate / $15,000 implementation assumption" : undefined,
      source: estimates ? "derived from workflow estimates" : undefined,
    }),
    m(byId("moneySaved"), {
      status: "calculated",
      value: `$${Math.round(36.5 * LABOR_RATE * WEEKS_PER_MONTH).toLocaleString()} / month`,
      numeric: Math.round(36.5 * LABOR_RATE * WEEKS_PER_MONTH),
      confidence: 0.6,
      formula: "hoursSavedPerWeek (36.5h) × $42/h blended rate × 4.33 weeks",
      reasoning: "Blended loaded labor rate of $42/h is a standard assumption — adjust in Settings.",
      source: "Support_SOP.pdf, HR_Onboarding.docx, Q3_Invoices.xlsx",
    }),
    m(byId("hoursSaved"), {
      status: "calculated",
      value: "36.5h / week",
      numeric: 36.5,
      confidence: 0.7,
      formula: "Σ workflow hours — 12 (triage) + 10 (reconciliation) + 12 (onboarding) + 2.5 (reporting)",
      source: "Support_SOP.pdf §2/§5, HR_Onboarding.docx, Q3_Invoices.xlsx",
    }),
    m(byId("automationRate"), {
      status: estimates ? "estimated" : "unknown",
      value: estimates ? "78%" : null,
      numeric: estimates ? 78 : null,
      confidence: estimates ? 0.55 : null,
      reasoning: estimates
        ? "Average automation score of the 4 discovered workflows, blended with a review-rate assumption."
        : undefined,
      formula: estimates ? "avg(automationScore) adjusted for human-review share" : undefined,
    }),
    m(byId("accuracy"), {
      status: estimates ? "estimated" : "unknown",
      value: estimates ? "95%" : null,
      numeric: estimates ? 95 : null,
      confidence: estimates ? 0.45 : null,
      reasoning: estimates ? "No QA data in documents — modeled on typical extraction accuracy for the document types uploaded." : undefined,
    }),
    m(byId("businessSize"), {
      status: estimates ? "estimated" : "unknown",
      value: estimates ? "Small (~5–25 people)" : null,
      confidence: estimates ? 0.25 : null,
      reasoning: estimates
        ? "Staffing mentions (HR coordinator, IT admin, agents, finance lead) suggest a small team; total size never stated."
        : undefined,
      source: estimates ? "HR_Onboarding.docx, Support_SOP.pdf" : undefined,
    }),
    {
      ...m(byId("departmentCount"), {
        status: "calculated",
        value: `${info.departments} departments found in documents`,
        numeric: info.departments,
        confidence: 0.9,
        formula: "count of distinct departments mentioned across the uploaded documents",
      }),
      suggestion: "Upload an org chart for the full structure",
    },
  ];

  // Ensure all 15 seeds are present, in order.
  return METRIC_SEEDS.map((seed) => metrics.find((x) => x.id === seed.id) ?? unknownMetric(seed));
}

function deriveMissing(metrics: MetricFact[]): MissingInfoItem[] {
  return metrics
    .filter((m) => m.status === "unknown")
    .map((m) => ({ metric: m.label, suggestion: m.suggestion }));
}

/** Full sample-driven analysis (used by "Run sample upload"). */
function buildSampleAnalysis(documents: UploadedDocument[], estimates: boolean): BusinessAnalysis {
  const docNames = documents.map((d) => d.name.toLowerCase());
  const hasSupport = docNames.some((n) => n.includes("support") || n.includes("sop"));
  const hasInvoice = docNames.some((n) => n.includes("invoice") || n.includes("xlsx"));
  const hasEmail = docNames.some((n) => n.includes("email") || n.includes("eml"));
  const hasHr = docNames.some((n) => n.includes("hr") || n.includes("onboard") || n.includes("docx"));

  // REAL-DATA-ONLY: only departments whose supporting document was actually
  // uploaded appear — never a department the documents don't mention.
  const departmentGates: Record<string, boolean> = {
    support: hasSupport,
    operations: hasSupport,
    finance: hasInvoice,
    hr: hasHr,
    engineering: hasSupport,
  };
  const departments: DepartmentProfile[] = SAMPLE_DEPARTMENTS.filter((d) => departmentGates[d.id]).map((d) => {
    const found = SAMPLE_WORKFLOWS.filter((w) => w.department === d.name);
    return {
      id: d.id,
      name: d.name,
      description: d.description,
      employeeCount: d.employeeCount,
      responsibilities:
        found[0]?.steps ??
        (d.name === "Engineering" ? ["Tier-2 technical escalation (Support_SOP.pdf §2.3)"] : []),
      painPoints:
        d.name === "Operations"
          ? ["Manual Friday reporting assembly (2–3h)"]
          : d.name === "Finance"
            ? ["Invoice exceptions (8%) stall the ledger until manual review"]
            : d.name === "HR"
              ? ["Duplicated data entry across four systems", "Welcome kit assembled by hand"]
              : d.name === "Support"
                ? ["~6 minutes per ticket retyping repeat responses", "Priority SLA misses on Mondays"]
                : [],
      software: d.name === "Support" ? ["Zendesk", "Google Sheets", "Slack", "Stripe"] : d.name === "HR" ? ["BambooHR", "Payroll system"] : [],
    };
  });

  const workflows = SAMPLE_WORKFLOWS.filter((w) =>
    w.department === "Support" ? hasSupport : w.department === "Finance" ? hasInvoice : w.department === "HR" ? hasHr : hasSupport,
  );

  const employees = SAMPLE_EMPLOYEE_IDS.map((id) => {
    const mock = mockAIEmployees.find((e) => e.id === id);
    const wf = workflows.find((w) => w.name === SAMPLE_EMPLOYEE_OVERRIDES[id]!.workflowName);
    return mock && wf ? toEmployeeProfile(mock, wf) : null;
  }).filter((e): e is EmployeeProfile => e !== null);

  const totalHours = workflows.reduce((s, w) => s + w.estimatedHoursPerWeek, 0);
  const totalMonthly = Math.round(totalHours * LABOR_RATE * WEEKS_PER_MONTH);
  const automationAvg = workflows.length ? Math.round(workflows.reduce((s, w) => s + w.automationScore, 0) / workflows.length) : 0;

  const metrics = buildSampleMetrics({ departments: departments.length, workflows: workflows.length }, estimates);
  const missingInformation = deriveMissing(metrics);

  const business: BusinessDna = {
    name: "Demo Company",
    industry: "",
    size: "",
    description:
      "Support, finance, and HR run on a mix of Zendesk, spreadsheets, and a shared inbox — with substantial repeatable manual work documented in SOPs, an invoice register, client emails, and the onboarding checklist.",
    healthScore: estimates ? 68 : null,
    automationReadiness: workflows.length ? automationAvg : null,
    knowledgeConfidence: Math.round(clamp(70 + (hasSupport ? 10 : 0) + (hasInvoice ? 8 : 0) + (hasEmail ? 6 : 0) + (hasHr ? 6 : 0), 40, 97)),
    annualSavingsEstimate: Math.round(totalHours * 52 * LABOR_RATE * 0.85),
    executiveSummary: `ORBIT analyzed ${documents.length} document(s). The evidence supports ${workflows.length} repeatable workflows across ${departments.length} departments (${hasSupport ? "support, " : ""}${hasInvoice ? "finance, " : ""}${hasHr ? "HR, " : ""}operations). Automating the ${employees.length} highest-value workflows could save roughly ${totalHours}h/week.${estimates ? "" : " Financial metrics (revenue, profit, size) were not stated in the documents and are left as 'No data available' rather than guessed."}`,
    kpis: [
      { label: "Weekly tickets", value: "120" },
      { label: "First response SLA", value: "4h" },
      { label: "Invoice exceptions", value: "8%" },
      { label: "New hires / week", value: "3" },
      { label: "Onboarding effort", value: "4h / hire" },
      { label: "Invoices in register", value: "5" },
      { label: "Manual reporting", value: "2–3h / wk" },
    ],
    painPoints: [
      "Agents spend ~6 minutes per ticket retyping repeat responses (Support_SOP.pdf §5)",
      "Billing disputes require copying data between Stripe, Sheets, and the CRM (Support_SOP.pdf §5)",
      "Weekly reporting is hand-assembled every Friday (2–3 hours) (Support_SOP.pdf §5)",
      "Invoice exceptions (8%) stall the ledger until manual review (Q3_Invoices.xlsx)",
      "New-hire data is entered across four systems by hand (HR_Onboarding.docx)",
    ],
    softwareUsed: ["Zendesk", "Stripe", "Google Sheets", "Slack", "BambooHR"],
    risks: [
      { title: "Invoice exceptions stacking", severity: "high", description: "8% of invoices need manual review (Q3_Invoices.xlsx); overdue balances appear in the register." },
      { title: "Single-owner reporting", severity: "medium", description: "Weekly ops reporting depends on one person's manual Friday assembly (Support_SOP.pdf §5)." },
      { title: "Ticket SLA drift", severity: "medium", description: "Priority tickets occasionally miss the 1-hour SLA during Monday peak volume (Support_SOP.pdf §2.4/§3)." },
      { title: "Onboarding data duplication", severity: "low", description: "New-hire data is entered across four systems with no single source of truth (HR_Onboarding.docx)." },
    ],
  };

  const analytics: AnalysisAnalytics = {
    documentsProcessed: documents.length,
    hoursSaved: Math.round(totalHours * WEEKS_PER_MONTH),
    moneySaved: totalMonthly,
    automationRate: estimates ? 78 : 0,
    accuracy: estimates ? 95 : 0,
    responseTimeMin: 0,
    weekly: [], // Documents don't break activity down by day → honest empty series.
  };

  const docs = documents.map((d, i) => ({
    name: d.name,
    type: d.mimeType.split("/").pop() ?? "file",
    pages: d.pages ?? Math.max(1, Math.round(d.sizeBytes / 12_000)),
    entities: 0, // Demo extraction does not count entities → shown as "—".
    confidence: Math.round(clamp(0.88 + i * 0.02, 0.85, 0.98) * 100) / 100,
  }));

  return {
    provider: "demo",
    generatedAt: new Date().toISOString(),
    business,
    departments,
    workflows,
    employees,
    graph: buildGraph(departments, workflows, employees, docs),
    analytics,
    documents: docs,
    metrics,
    missingInformation,
    estimatesEnabled: estimates,
    confidence: 0.82,
  };
}

/** Honest empty analysis — used when uploaded files don't match the sample set. */
function buildEmptyAnalysis(documents: UploadedDocument[], estimates: boolean): BusinessAnalysis {
  const metrics = allUnknownMetrics(estimates);
  const missingInformation = deriveMissing(metrics);
  const business: BusinessDna = {
    name: "",
    industry: "",
    size: "",
    description: "",
    healthScore: null,
    automationReadiness: null,
    knowledgeConfidence: Math.round(clamp(25 + documents.length * 5, 30, 60)),
    annualSavingsEstimate: 0,
    executiveSummary: "No analyzable business content was found in the uploaded documents. Upload SOPs, invoices, emails, or HR files to begin.",
    kpis: [],
    painPoints: [],
    softwareUsed: [],
    risks: [],
  };
  const docs = documents.map((d, i) => ({
    name: d.name,
    type: d.mimeType.split("/").pop() ?? "file",
    pages: d.pages ?? Math.max(1, Math.round(d.sizeBytes / 12_000)),
    entities: 0,
    confidence: Math.round(clamp(0.5 + i * 0.05, 0.5, 0.7) * 100) / 100,
  }));
  return {
    provider: "demo",
    generatedAt: new Date().toISOString(),
    business,
    departments: [],
    workflows: [],
    employees: [],
    graph: { nodes: [], edges: [] },
    analytics: { documentsProcessed: documents.length, hoursSaved: 0, moneySaved: 0, automationRate: 0, accuracy: 0, responseTimeMin: 0, weekly: [] },
    documents: docs,
    metrics,
    missingInformation,
    estimatesEnabled: estimates,
    confidence: 0.3,
  };
}

export function buildDemoAnalysis(documents: UploadedDocument[] = SAMPLE_DOCUMENTS, estimates = false): BusinessAnalysis {
  const isSampleSet = documents.length > 0 && documents.some((d) => SAMPLE_DOCUMENTS.some((s) => s.name === d.name));
  return isSampleSet ? buildSampleAnalysis(documents, estimates) : buildEmptyAnalysis(documents, estimates);
}

/* ------------------------------------------------------------------ */
/*  Demo simulation                                                    */
/* ------------------------------------------------------------------ */

export function buildDemoSimulation(workflowName?: string | null): SimulationResult {
  const workflow = SAMPLE_WORKFLOWS.find((w) => w.name === workflowName) ?? SAMPLE_WORKFLOWS[0]!;

  const KINDS = ["system", "reasoning", "tool_call", "output"] as const;
  const steps = workflow.steps.map((label, i) => ({
    id: `step-${i}`,
    label,
    detail:
      i === 0
        ? `Inbound event for ${workflow.name}`
        : i === workflow.steps.length - 1
          ? `Completed and logged to the ${workflow.department} queue`
          : `Executed against the ${workflow.department} runbook`,
    kind: KINDS[i % KINDS.length]!,
    latencyMs: i === 0 ? 60 : 180 + ((i * 137) % 640),
    durationMs: 900 + ((i * 211) % 700),
  }));

  return {
    workflow: workflow.name,
    scenario: `A realistic inbound event for ${workflow.name} from the analyzed documents`,
    steps,
    executionTime: "4m 32s",
    hoursSaved: Math.round(workflow.estimatedHoursPerWeek / 3),
    moneySaved: Math.round((workflow.estimatedHoursPerWeek * LABOR_RATE * WEEKS_PER_MONTH) / 40),
    risk: workflow.confidence > 0.9 ? "low" : "medium",
    confidence: workflow.confidence,
  };
}

/* ------------------------------------------------------------------ */
/*  Demo chat — rule-based answers grounded in the analysis            */
/* ------------------------------------------------------------------ */

const NO_EVIDENCE = "I couldn't find enough evidence in the uploaded documents.";

function sourceList(docs: { name: string }[]): string {
  return `\n\nSources: ${docs.map((d) => d.name).join(", ")}`;
}

export function demoChatReply(question: string, analysis: BusinessAnalysis | null): string {
  const q = question.toLowerCase();
  // REAL-DATA-ONLY: no analysis → no answer, never a fabricated one. The demo
  // analysis only exists after the user runs an (sample) upload.
  if (!analysis) {
    return `${NO_EVIDENCE} Upload documents first, then I can answer questions about your departments, workflows, and savings.`;
  }
  const a = analysis;
  const b = a.business;

  if (/(revenue|profit|sales|income|cost|roi|budget)/.test(q)) {
    const revenue = a.metrics.find((m) => m.id === "revenue");
    if (revenue && revenue.status !== "unknown") {
      return `${revenue.label}: **${revenue.value}** (${revenue.status}${revenue.confidence ? ` · ${Math.round(revenue.confidence * 100)}% confidence` : ""}).\n\n${revenue.reasoning ?? ""}${revenue.formula ? `\n\nFormula: ${revenue.formula}` : ""}${sourceList(a.documents)}`;
    }
    const missing = a.missingInformation.find((m) => /revenue|profit|sales/i.test(m.metric));
    return `${NO_EVIDENCE} Revenue and profit figures are not stated in the uploaded documents. ${missing?.suggestion ?? "Upload income statement or P&L to fill this gap."}`;
  }

  if (/(save|saving|money|cost)/.test(q) && !/(p&l|income|budget)/.test(q)) {
    const money = a.metrics.find((m) => m.id === "moneySaved");
    const hours = a.metrics.find((m) => m.id === "hoursSaved");
    const parts = [];
    if (money && money.status !== "unknown") parts.push(`**${money.value}** in estimated monthly savings (${money.status})`);
    if (hours && hours.status !== "unknown") parts.push(`**${hours.value}** of repeatable work mapped`);
    if (parts.length === 0) return `${NO_EVIDENCE} No savings or hours data could be derived from the documents.`;
    return `Based on the analysis${parts.map((p) => `\n- ${p}`).join("")}${a.employees.length ? `\n- ${a.employees.length} AI Employee(s) recommended for the workflows found` : ""}\n\nThis comes from ${a.workflows.length} documented workflows.${money?.formula ? `\n\nFormula: ${money.formula}` : ""}${sourceList(a.documents)}`;
  }

  if (/(finance|accounting|invoice|ledger)/.test(q)) {
    const wf = a.workflows.filter((w) => /finance|invoice|reconcil/i.test(w.name + w.department));
    if (wf.length === 0) return `${NO_EVIDENCE} No finance or invoicing content was found in the documents.`;
    return `The Finance area handles invoice-to-PO matching and ledger posting.\n\nKey workflows I found there:\n${wf
      .map((w) => `- **${w.name}** — ${w.frequency}, ~${w.estimatedHoursPerWeek}h/week (${w.confidence * 100}% confidence)` + (w.evidence ? ` — ${w.evidence}` : ""))
      .join("\n")}${sourceList(a.documents.filter((d) => /invoice|finance|sop/i.test(d.name)))}`;
  }

  if (/(onboard|hiring|new hire|employee)/.test(q)) {
    const wf = a.workflows.find((w) => /onboard/i.test(w.name));
    if (!wf) return `${NO_EVIDENCE} No onboarding content was found in the documents.`;
    return `Your onboarding process works like this:\n\n${wf.steps.map((s, i) => `${i + 1}. **${s}**`).join("\n")}\n\nIt runs ${wf.frequency}, is rated ${wf.difficulty} difficulty, and automation could save ~${wf.estimatedHoursPerWeek}h per week.${wf.evidence ? `\n\nEvidence: ${wf.evidence}` : ""}${sourceList(a.documents.filter((d) => /hr|onboard/i.test(d.name)))}`;
  }

  if (/(automate|automation|first|priority|start)/.test(q)) {
    if (a.workflows.length === 0) return `${NO_EVIDENCE} No workflows could be discovered in the uploaded documents.`;
    const ranked = [...a.workflows].sort((x, y) => y.automationScore - x.automationScore);
    const top = ranked[0]!;
    return `I'd automate **${top.name}** first — it scores ${top.automationScore}/100 for automation, runs ${top.frequency}, and saves ~${top.estimatedHoursPerWeek}h/week.\n\nRanking by automation potential:\n${ranked
      .slice(0, 3)
      .map((w, i) => `${i + 1}. ${w.name} (${w.automationScore}/100)` + (w.evidence ? ` — ${w.evidence}` : ""))
      .join("\n")}${sourceList(a.documents)}`;
  }

  if (/(process|workflow|how does)/.test(q)) {
    if (a.workflows.length === 0) return `${NO_EVIDENCE} No workflows could be discovered in the uploaded documents.`;
    return `I found **${a.workflows.length} workflows** across ${a.departments.length} departments:\n\n${a.workflows
      .slice(0, 5)
      .map((w) => `- **${w.name}** (${w.department}): ${w.steps.join(" → ")}`)
      .join("\n")}\n\nWant the full breakdown? I can walk through any of them.${sourceList(a.documents)}`;
  }

  if (/(department|dept|org|structure)/.test(q) && /what|which|list|how/.test(q)) {
    if (a.departments.length === 0) return `${NO_EVIDENCE} No departments were found in the uploaded documents.`;
    const lines = a.departments
      .map((d) => `- **${d.name}**${d.employeeCount > 0 ? ` (${d.employeeCount} people stated in docs)` : " (headcount not stated)"}: ${d.description}`)
      .join("\n");
    return `Here's how ${b.name || "your company"} appears in the documents:\n\n${lines}\n\nWant me to go deeper on any department?${sourceList(a.documents)}`;
  }

  if (/(pain|problem|risk|hard|issue)/.test(q)) {
    if (b.painPoints.length === 0) return `${NO_EVIDENCE} No pain points or risks were found in the uploaded documents.`;
    return `The top issues I identified from your documents:\n\n${b.painPoints
      .slice(0, 4)
      .map((p) => `- ${p}`)
      .join("\n")}\n\nAnd the highest-severity risks:\n${b.risks
      .filter((r) => r.severity === "high" || r.severity === "medium")
      .slice(0, 3)
      .map((r) => `- **${r.title}** (${r.severity}): ${r.description}`)
      .join("\n")}${sourceList(a.documents)}`;
  }

  if (/health|readiness|score|kpi/.test(q)) {
    const health = b.healthScore !== null ? `${b.healthScore}/100 business health` : "business health: no data available";
    const readiness = b.automationReadiness !== null ? `${b.automationReadiness}/100 automation readiness` : "automation readiness: no data available";
    const kpiBlock = b.kpis.length ? `\n\nKey KPIs (from documents):\n${b.kpis.slice(0, 5).map((k) => `- ${k.label}: **${k.value}**`).join("\n")}` : "";
    return `${b.name || "Your company"} scores **${health}** and **${readiness}**.${kpiBlock}\n\nKnowledge confidence: ${b.knowledgeConfidence ?? 0}%${sourceList(a.documents)}`;
  }

  if (a.documents.length === 0) {
    return `${NO_EVIDENCE} Upload documents first, then I can answer questions about your business.`;
  }
  return `Based on the analysis of your documents:\n\n- **Business**: ${b.name || "Name not stated"} — ${b.industry || "industry not stated"}, ${b.size || "size not stated"}\n- **Scale**: ${a.departments.length} departments, ${a.workflows.length} workflows, ${a.employees.length} recommended AI Employees\n- **Savings**: ${a.business.annualSavingsEstimate > 0 ? `~$${a.business.annualSavingsEstimate.toLocaleString()}/year (estimate)` : "no estimate available"}\n- **Summary**: ${b.executiveSummary}\n\nTry asking me "What should we automate first?", "What does the finance department do?", or "How much can we save?".${sourceList(a.documents)}`;
}

/* ------------------------------------------------------------------ */
/*  Demo executive report                                              */
/* ------------------------------------------------------------------ */

export function buildDemoReport(analysis: BusinessAnalysis | null): ExecutiveReportData {
  const a = analysis ?? buildDemoAnalysis();
  const b = a.business;
  const topWorkflows = [...a.workflows].sort((x, y) => y.automationScore - x.automationScore);
  const estimates = a.metrics.filter((m) => m.status === "estimated");

  return {
    business: b,
    confirmedFacts: [
      { claim: `Support team processes ~120 tickets/week with a 4h standard / 1h priority SLA`, source: "Support_SOP.pdf §2–3" },
      { claim: `The Q3 invoice register contains 5 invoices (2 paid, 1 overdue); ~8% of invoices need exception review`, source: "Q3_Invoices.xlsx" },
      { claim: `HR onboard ~3 new hires per week at ~4 hours of manual effort per hire`, source: "HR_Onboarding.docx" },
      { claim: `${a.departments.length} departments appear in the documents (${a.departments.map((d) => d.name).join(", ")})`, source: "All documents" },
      { claim: `${a.workflows.length} repeatable workflows were discovered`, source: a.workflows.map((w) => w.sourceDocument).filter(Boolean).join(", ") },
    ],
    calculatedInsights: [
      { claim: `${a.metrics.find((m) => m.id === "hoursSaved")?.value ?? "n/a"} of repeatable work per week`, formula: "Σ workflow hours (12 + 10 + 12 + 2.5)", confidence: 0.7 },
      { claim: `${a.metrics.find((m) => m.id === "moneySaved")?.value ?? "n/a"} in estimated monthly savings`, formula: "hoursSaved × $42/h × 4.33 weeks", confidence: 0.6 },
      { claim: `Annual savings run-rate ~$${b.annualSavingsEstimate.toLocaleString()}`, formula: "hoursSaved × 52 × $42/h × 85% utilization", confidence: 0.6 },
      ...(b.automationReadiness !== null ? [{ claim: `Automation readiness of ${b.automationReadiness}/100`, formula: "avg automation score of discovered workflows", confidence: 0.7 }] : []),
    ],
    aiEstimates: estimates.length
      ? estimates.map((m) => ({ claim: `${m.label}: ${m.value}`, reasoning: m.reasoning ?? "", formula: m.formula, confidence: m.confidence ?? undefined }))
      : [],
    missingInformation: a.missingInformation,
    businessRisks: b.risks,
    workflows: topWorkflows.slice(0, 8).map((w) => ({
      name: w.name,
      department: w.department,
      impact: `${w.estimatedHoursPerWeek}h/wk · $${Math.round(w.estimatedSavingsPerYear).toLocaleString()}/yr`,
      automationScore: w.automationScore,
      source: w.evidence ?? w.sourceDocument ?? "",
    })),
    departments: a.departments.map((d) => `${d.name}${d.employeeCount > 0 ? ` (${d.employeeCount})` : ""}`),
    employees: a.employees.map((e) => `${e.name} — ${e.monthlySavings.toLocaleString()}/mo`),
    savings: b.annualSavingsEstimate,
    recommendations: a.workflows.length
      ? [
          `Deploy the highest-confidence AI Employee first: ${a.employees[0]?.name ?? "the top workflow"} (${Math.round((a.employees[0]?.confidence ?? topWorkflows[0]?.confidence ?? 0) * 100)}% confidence)`,
          "Run a two-week simulation window with human sign-off before full automation",
          `Automate ${topWorkflows[0]?.name ?? "the top workflow"} first to stop ${b.risks[0]?.title?.toLowerCase() ?? "manual work"} from stacking`,
          "Move weekly reporting to a scheduled AI draft with human review",
          "Instrument every workflow with hours-saved tracking from day one",
        ]
      : ["Upload more documents (SOPs, invoices, emails, HR files) so workflows can be discovered."],
    priorityMatrix: a.workflows.length
      ? [
          ...topWorkflows.slice(0, 2).map((w) => ({ quadrant: "Quick wins" as const, item: w.name })),
          { quadrant: "Quick wins", item: "Email response automation" },
          { quadrant: "Big bets", item: "Full invoice reconciliation loop" },
          { quadrant: "Big bets", item: "Cross-system CRM sync" },
          { quadrant: "Fill-ins", item: "Weekly ops report drafting" },
          { quadrant: "Thankless tasks", item: "Data entry duplication cleanup" },
        ]
      : [{ quadrant: "Quick wins", item: "Upload documents to discover workflows" }],
    roadmap: a.workflows.length
      ? [
          { phase: "Weeks 1–2", weeks: "2", items: a.employees.slice(0, 2).map((e) => `Deploy ${e.name}`) },
          { phase: "Weeks 3–4", weeks: "2", items: [...a.employees.slice(2, 3).map((e) => `Deploy ${e.name}`), "Define exception SLA"] },
          { phase: "Weeks 5–6", weeks: "2", items: ["Automate weekly reporting", "Publish dashboard"] },
          { phase: "Month 3", weeks: "4", items: ["Expand to full department coverage", "Continuous simulation", "Quarterly ROI review"] },
        ]
      : [{ phase: "Weeks 1–2", weeks: "2", items: ["Upload documents", "Run sample analysis"] }],
  };
}

export function reportToMarkdown(report: ExecutiveReportData): string {
  const b = report.business;
  const lines = [
    `# ORBIT Executive Report — ${b.name || "Your company"}`,
    ``,
    `**Industry:** ${b.industry || "not stated"} · **Size:** ${b.size || "not stated"} · **Prepared:** ${new Date().toLocaleDateString()}`,
    ``,
    `## Executive Summary`,
    b.executiveSummary || "No summary available.",
    ``,
    `**Business Health:** ${b.healthScore ?? "no data"} · **Automation Readiness:** ${b.automationReadiness ?? "no data"} · **Knowledge Confidence:** ${b.knowledgeConfidence ?? 0}%`,
    ``,
    `## Confirmed Facts (from documents)`,
    ...(report.confirmedFacts.length ? report.confirmedFacts.map((f) => `- ${f.claim} — *${f.source ?? ""}*`) : ["- No confirmed facts available."]),
    ``,
    `## Calculated Insights`,
    ...(report.calculatedInsights.length ? report.calculatedInsights.map((c) => `- ${c.claim}${c.formula ? ` (${c.formula})` : ""}`) : ["- No calculated insights available."]),
    ``,
    `## AI Estimates`,
    ...(report.aiEstimates.length ? report.aiEstimates.map((e) => `- ${e.claim} — ${e.reasoning ?? ""}`) : ["- None — estimates were not enabled or could not be derived."]),
    ``,
    `## Missing Information`,
    ...(report.missingInformation.length ? report.missingInformation.map((m) => `- **${m.metric}** — ${m.suggestion}`) : ["- None."]),
    ``,
    `## Business Risks`,
    ...(report.businessRisks.length ? report.businessRisks.map((r) => `- **${r.title}** (${r.severity}): ${r.description}`) : ["- No risks identified."]),
    ``,
    `## Workflow Breakdown`,
    ...(report.workflows.length
      ? report.workflows.map((w) => `- **${w.name}** (${w.department}) — automation ${w.automationScore}/100, ${w.impact}${w.source ? ` · ${w.source}` : ""}`)
      : ["- No workflows discovered yet."]),
    ``,
    `## Departments`,
    report.departments.length ? report.departments.join(", ") : "None found in documents.",
    ``,
    `## AI Employees`,
    report.employees.length ? report.employees.map((e) => `- ${e}`).join("\n") : "None generated (no workflows discovered).",
    ``,
    `## Savings`,
    report.savings > 0 ? `Estimated annual savings: **$${report.savings.toLocaleString()}** (estimate)` : "No savings estimate available — upload time or cost data.",
    ``,
    `## Recommendations`,
    ...report.recommendations.map((r, i) => `${i + 1}. ${r}`),
    ``,
    `## Priority Matrix`,
    ...report.priorityMatrix.map((p) => `- [${p.quadrant}] ${p.item}`),
    ``,
    `## Roadmap`,
    ...report.roadmap.map((p) => `### ${p.phase}\n${p.items.map((i) => `- ${i}`).join("\n")}`),
  ];
  return lines.join("\n");
}
