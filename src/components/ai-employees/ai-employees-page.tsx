"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  Eye,
  Zap,
  DollarSign,
  Clock,
  Brain,
  ListChecks,
  Terminal,
  Workflow,
  History,
  Gauge,
  FileUp,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import { EmptyState } from "@/components/shared/empty-state";
import { NoDocumentsDialog } from "@/components/shared/no-documents-dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useOrbit } from "@/providers/orbit-provider";
import { analysisToEmployees } from "@/lib/orbit-client";
import type { MockAIEmployee } from "@/lib/mock-data";

/* ------------------------------------------------------------------ */
/*  Status config                                                      */
/* ------------------------------------------------------------------ */

const STATUS_TONE: Record<MockAIEmployee["status"], string> = {
  deployed: "border-success/30",
  simulating: "border-info/30",
  draft: "border-border",
  needs_review: "border-warning/30",
  paused: "border-border",
  recommended: "border-border",
};

function ConfidenceBar({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.round(value * 100)}%` }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
        className="h-full rounded-full bg-gradient-to-r from-primary to-info"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Detail drawer tabs                                                 */
/* ------------------------------------------------------------------ */

type TabKey =
  | "overview"
  | "responsibilities"
  | "prompt"
  | "tools"
  | "workflow"
  | "history"
  | "performance";

const TABS: { key: TabKey; label: string; icon: typeof Bot }[] = [
  { key: "overview", label: "Overview", icon: Brain },
  { key: "responsibilities", label: "Responsibilities", icon: ListChecks },
  { key: "prompt", label: "Prompt", icon: Terminal },
  { key: "tools", label: "Tools", icon: Zap },
  { key: "workflow", label: "Workflow", icon: Workflow },
  { key: "history", label: "Simulation History", icon: History },
  { key: "performance", label: "Performance", icon: Gauge },
];

function EmployeeDrawer({
  employee,
  open,
  onOpenChange,
}: {
  employee: MockAIEmployee | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [tab, setTab] = useState<TabKey>("overview");

  if (!employee) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full max-w-xl overflow-y-auto p-0 sm:max-w-2xl">
        <div className="sticky top-0 z-10 border-b border-border bg-card/90 p-5 backdrop-blur-md">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-sm font-semibold text-primary">
                {employee.avatarSeed}
              </div>
              <div>
                <p className="text-base font-semibold">{employee.name}</p>
                <p className="text-xs text-muted-foreground">{employee.role}</p>
              </div>
              <StatusBadge status={employee.status} />
            </SheetTitle>
          </SheetHeader>

          <div className="mt-4 flex gap-1 overflow-x-auto pb-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                  tab === t.key
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-accent",
                )}
              >
                <t.icon className="size-3.5" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              {tab === "overview" && (
                <div className="space-y-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {employee.description}
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-border bg-background p-3">
                      <Clock className="size-4 text-primary" />
                      <p className="mt-2 text-lg font-semibold">
                        {employee.hoursSavedPerWeek}h
                      </p>
                      <p className="text-xs text-muted-foreground">saved / week</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <DollarSign className="size-4 text-success" />
                      <p className="mt-2 text-lg font-semibold">
                        {employee.costSavedPerMonth}
                      </p>
                      <p className="text-xs text-muted-foreground">/ month</p>
                    </div>
                    <div className="rounded-xl border border-border bg-background p-3">
                      <Brain className="size-4 text-info" />
                      <p className="mt-2 text-lg font-semibold">
                        {Math.round(employee.confidence * 100)}%
                      </p>
                      <p className="text-xs text-muted-foreground">confidence</p>
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                      Confidence score
                    </p>
                    <ConfidenceBar value={employee.confidence} />
                  </div>
                </div>
              )}

              {tab === "responsibilities" && (
                <ul className="space-y-2.5">
                  {employee.responsibilities.map((r, i) => (
                    <motion.li
                      key={r}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                      className="flex items-start gap-3 rounded-lg border border-border bg-background px-3 py-2.5"
                    >
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
                        {i + 1}
                      </span>
                      <span className="text-sm">{r}</span>
                    </motion.li>
                  ))}
                </ul>
              )}

              {tab === "prompt" && (
                <div className="rounded-xl border border-border bg-background p-4">
                  <p className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <Terminal className="size-3.5" />
                    System prompt
                  </p>
                  <p className="whitespace-pre-wrap rounded-lg bg-muted/60 p-4 font-mono text-xs leading-relaxed text-foreground/90">
                    {employee.prompt}
                  </p>
                </div>
              )}

              {tab === "tools" && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {employee.tools.map((tool, i) => (
                    <motion.div
                      key={tool}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.06 }}
                      className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3"
                    >
                      <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                        <Zap className="size-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{tool}</p>
                        <p className="text-xs text-muted-foreground">Connected</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {tab === "workflow" && (
                <div className="space-y-0">
                  <p className="mb-3 text-sm font-medium">{employee.workflowName}</p>
                  <div className="flex flex-col gap-2">
                    {employee.workflowSteps.map((step, i) => (
                      <div key={step} className="flex items-center gap-3">
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: i * 0.08 }}
                          className={cn(
                            "flex size-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                            i === employee.workflowSteps.length - 1
                              ? "border-success/40 bg-success/15 text-success"
                              : "border-primary/40 bg-primary/10 text-primary",
                          )}
                        >
                          {i + 1}
                        </motion.div>
                        <motion.p
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.05 + i * 0.08 }}
                          className="text-sm"
                        >
                          {step}
                        </motion.p>
                        {i < employee.workflowSteps.length - 1 && (
                          <div className="ml-1 h-px w-4 bg-border" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === "history" && (
                <div className="space-y-2.5">
                  {employee.simulationHistory && employee.simulationHistory.length > 0 ? (
                    employee.simulationHistory.map((run, i) => (
                      <motion.div
                        key={run.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.06 }}
                        className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3"
                      >
                        <div>
                          <p className="text-sm font-medium">{run.date}</p>
                          <p className="text-xs text-muted-foreground">
                            {run.scenarios} scenarios · {run.duration}
                          </p>
                        </div>
                        <StatusBadge status={run.verdict} />
                      </motion.div>
                    ))
                  ) : (
                    <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
                      <p className="text-sm font-medium text-muted-foreground">No simulation runs yet</p>
                      <p className="mt-1 text-xs text-muted-foreground/70">
                        Run a simulation on the Simulation page to build this employee's track record.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {tab === "performance" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Hours / week", value: `${employee.hoursSavedPerWeek}h`, icon: Brain, available: true },
                      { label: "Confidence", value: `${Math.round(employee.confidence * 100)}%`, icon: Gauge, available: true },
                      { label: "Accuracy", value: employee.performance?.accuracy != null ? `${employee.performance.accuracy}%` : null, icon: Gauge },
                      { label: "Tasks completed", value: employee.performance?.tasksCompleted != null ? employee.performance.tasksCompleted.toLocaleString() : null, icon: ListChecks },
                      { label: "Avg response", value: employee.performance?.avgResponseMs != null ? `${employee.performance.avgResponseMs}ms` : null, icon: Clock },
                      { label: "Uptime", value: employee.performance?.uptime != null ? `${employee.performance.uptime}%` : null, icon: Bot },
                    ].map((m, i) => (
                      <motion.div
                        key={m.label}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: i * 0.05 }}
                        className={cn(
                          "rounded-xl border bg-background p-4",
                          m.value != null ? "border-border" : "border-dashed border-border",
                        )}
                      >
                        <m.icon className="size-4 text-primary" />
                        {m.value != null ? (
                          <p className="mt-2 text-xl font-semibold">{m.value}</p>
                        ) : (
                          <p className="mt-2 text-sm font-medium text-muted-foreground">No data available</p>
                        )}
                        <p className="text-xs text-muted-foreground">{m.label}</p>
                        {m.value == null && (
                          <p className="mt-1 text-[10px] text-muted-foreground/70">
                            Measured after the first real simulation run.
                          </p>
                        )}
                      </motion.div>
                    ))}
                  </div>
                  <p className="flex items-start gap-2 rounded-lg border border-info/20 bg-info/5 px-3 py-2.5 text-xs text-muted-foreground">
                    <FileText className="mt-0.5 size-3.5 shrink-0 text-info" />
                    Hours and confidence come from the analyzed workflows. Accuracy, response time, uptime and task
                    counts are only real after this employee runs in production.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function AIEmployeesPage() {
  const [selected, setSelected] = useState<MockAIEmployee | null>(null);
  const [open, setOpen] = useState(false);
  const [showNoDocs, setShowNoDocs] = useState(false);
  const { analysis, aiMode } = useOrbit();
  const router = useRouter();

  // REAL-DATA-ONLY: without an analysis, never fabricate employees. Employees
  // are generated ONLY for workflows that actually exist in the documents.
  const isEmpty = !analysis;

  const employees = useMemo(() => (analysis ? analysisToEmployees(analysis) : []), [analysis]);

  const openEmployee = (e: MockAIEmployee) => {
    setSelected(e);
    setOpen(true);
  };

  const totalHours = employees.reduce((s, e) => s + e.hoursSavedPerWeek, 0);
  const totalMonthly = employees.reduce(
    (s, e) => s + Number(e.costSavedPerMonth.replace(/[^0-9]/g, "") || 0),
    0,
  );

  if (isEmpty) {
    return (
      <div>
        <PageHeader title="AI Employees" description="Your AI workforce — generated from your workflows." />
        <EmptyState
          icon={Bot}
          title="No documents uploaded yet"
          description="Upload business documents to begin analysis — AI Employees are generated from your workflows."
          action={
            <Button size="sm" onClick={() => router.push("/uploads")}>
              <FileUp className="size-4" />
              Upload Files
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="AI Employees"
        description={`${employees.length} employees generated · ${totalHours}h saved per week`}
        action={
          <Button
            size="sm"
            onClick={() =>
              aiMode === "gemini" && !analysis ? setShowNoDocs(true) : employees[0] && openEmployee(employees[0])
            }
            disabled={employees.length === 0 && aiMode !== "gemini"}
            className="hidden sm:inline-flex"
          >
            <Bot className="size-4" />
            Generate employee
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {employees.map((e, i) => (
          <motion.div
            key={e.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.05 }}
            whileHover={{ y: -4 }}
            className="group cursor-pointer"
            onClick={() => openEmployee(e)}
          >
            <Card className={cn("h-full overflow-hidden p-5 transition-all duration-300 group-hover:shadow-elevated", STATUS_TONE[e.status])}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-sm font-semibold text-primary">
                    {e.avatarSeed}
                  </div>
                  <div>
                    <p className="text-sm font-semibold leading-tight">{e.name}</p>
                    <p className="text-xs text-muted-foreground">{e.role}</p>
                  </div>
                </div>
                <StatusBadge status={e.status} />
              </div>

              <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
                {e.description}
              </p>

              <div className="mt-4">
                <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>Confidence</span>
                  <span className="font-medium text-foreground">
                    {Math.round(e.confidence * 100)}%
                  </span>
                </div>
                <ConfidenceBar value={e.confidence} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-muted/60 px-3 py-2">
                  <p className="text-xs text-muted-foreground">Hours / week</p>
                  <p className="text-sm font-semibold">{e.hoursSavedPerWeek}h</p>
                </div>
                <div className="rounded-lg bg-muted/60 px-3 py-2">
                  <p className="text-xs text-muted-foreground">Saved / month</p>
                  <p className="text-sm font-semibold text-success">{e.costSavedPerMonth}</p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <span className="text-[10px] text-muted-foreground">
                  {e.simulationHistory && e.simulationHistory.length > 0
                    ? `${e.simulationHistory.length} simulation run(s)`
                    : "Awaiting first simulation"}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                  <Eye className="size-3.5" />
                  View
                </span>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-xl border border-info/20 bg-info/5 px-4 py-3 text-xs text-info">
        <DollarSign className="size-4 shrink-0" />
        Estimated monthly savings with all employees active:{" "}
        <AnimatedCounter value={totalMonthly} prefix="$" className="font-semibold" />
        <span className="text-info/70">(calculated from workflow hours × $42/h)</span>
      </div>

      <EmployeeDrawer employee={selected} open={open} onOpenChange={setOpen} />
      <NoDocumentsDialog open={showNoDocs} onOpenChange={setShowNoDocs} />
    </div>
  );
}
