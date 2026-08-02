"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Users, Waypoints, RefreshCcw, FileUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { useOrbit } from "@/providers/orbit-provider";
import { analysisToDepartments } from "@/lib/orbit-client";
import type { MockDepartment } from "@/lib/mock-data";

const DEPT_COLORS: Record<MockDepartment["accent"], { text: string; border: string }> = {
  primary: {
    text: "text-primary",
    border: "border-primary/40",
  },
  success: {
    text: "text-success",
    border: "border-success/40",
  },
  info: {
    text: "text-info",
    border: "border-info/40",
  },
  warning: {
    text: "text-warning",
    border: "border-warning/40",
  },
};

function ConnectorLines({ count }: { count: number }) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      preserveAspectRatio="none"
      viewBox="0 0 100 100"
      aria-hidden
    >
      {/* Root -> horizontal bus -> each department. Drawn only inside the
          connector band (see BusinessMapPage) so the animated lines never
          overlap the department cards, hover cards, or workflow expansion. */}
      {Array.from({ length: count }, (_, i) => {
        const x = (i + 0.5) * (100 / count);
        return (
          <g key={i}>
            <motion.line
              x1="50"
              y1="0"
              x2="50"
              y2="25"
              stroke="var(--color-border)"
              strokeWidth="0.4"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.3 + i * 0.05 }}
            />
            <motion.line
              x1={x}
              y1="25"
              x2="50"
              y2="25"
              stroke="var(--color-primary)"
              strokeOpacity="0.35"
              strokeWidth="0.3"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.5 + i * 0.05 }}
            />
            <motion.line
              x1={x}
              y1="25"
              x2={x}
              y2="100"
              stroke="var(--color-border)"
              strokeWidth="0.4"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.7 + i * 0.05 }}
            />
          </g>
        );
      })}
    </svg>
  );
}

export function BusinessMapPage() {
  const [selected, setSelected] = useState<MockDepartment | null>(null);
  const { analysis } = useOrbit();
  const router = useRouter();

  // REAL-DATA-ONLY: without an analysis, never fabricate an org map. Only
  // departments that actually appear in the documents are mapped.
  const isEmpty = !analysis;

  const departments = useMemo(
    () => (analysis ? analysisToDepartments(analysis) : []),
    [analysis],
  );

  const ceoWorkflows = useMemo(
    () => departments.flatMap((d) => d.workflows).length,
    [departments],
  );

  if (isEmpty) {
    return (
      <div>
        <PageHeader
          title="Business Map"
          description="How your company actually runs — reconstructed from your documents."
        />
        <EmptyState
          icon={Waypoints}
          title="No documents uploaded yet"
          description="Upload business documents to begin analysis — ORBIT will map how your company actually runs."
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
        title="Business Map"
        description={`How ${analysis?.business?.name ?? "your organization"} actually runs — reconstructed from your documents.`}
        action={
          <button
            onClick={() => setSelected(null)}
            className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent"
          >
            <RefreshCcw className="size-3.5" />
            Collapse
          </button>
        }
      />

      {departments.length === 0 ? (
        <EmptyState
          icon={Waypoints}
          title="No departments found in your documents"
          description="The business map only shows departments that were actually mentioned in your files."
          action={
            <Button size="sm" onClick={() => router.push("/uploads")}>
              <FileUp className="size-4" />
              Upload Files
            </Button>
          }
        />
      ) : (
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card/40 p-6 sm:p-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-30" />
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-72 w-[720px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

        {/* Org root — a UI scaffold, not a claim about the documents */}
        <div className="relative flex justify-center">
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            whileHover={{ y: -3 }}
            className="rounded-xl border border-primary/40 bg-card px-6 py-3 text-center shadow-glow"
          >
            <p className="text-sm font-semibold">{analysis?.business?.name || "Organization"}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">org chart root</p>
          </motion.div>
        </div>

        {/* Connector band — a fixed-height strip between the org root and
            the department grid. The animated connector lines are drawn only
            inside this strip, so they never run underneath the department
            cards, the hover cards, or the workflow expansion below. */}
        <div className="relative h-14 sm:h-16">
          <ConnectorLines count={departments.length} />
        </div>

        {/* Department nodes */}
        <div className="relative grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {departments.map((dept, i) => {
            const color = DEPT_COLORS[dept.accent];
            const isActive = selected?.id === dept.id;
            return (
              <motion.div
                key={dept.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 + i * 0.06 }}
                whileHover={{ y: -4 }}
                onClick={() => setSelected(isActive ? null : dept)}
                className={cn(
                  "group relative cursor-pointer rounded-xl border bg-card/80 p-4 text-center backdrop-blur-sm transition-all duration-300",
                  isActive ? cn("border-primary/60 bg-card shadow-glow", color.border) : "border-border hover:shadow-elevated",
                )}
              >
                <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-lg bg-primary/10">
                  <Users className={cn("size-4", color.text)} />
                </div>
                <p className="text-sm font-semibold">{dept.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{dept.employeeCount} people</p>
                <div className="mt-2 flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
                  <Waypoints className="size-3" />
                  {dept.workflows.length} workflow{dept.workflows.length === 1 ? "" : "s"}
                  <ChevronDown
                    className={cn(
                      "size-3 transition-transform duration-300",
                      isActive && "rotate-180",
                    )}
                  />
                </div>

                {/* Glass hover card — stays inside its own column (w-full,
                    capped) so it never covers a neighbouring department card;
                    it only overlaps the node's bottom edge so the hover state
                    survives the cursor's path into the card. */}
                <div
                  className="absolute top-full left-0 z-20 -mt-3 w-full min-w-[8rem] max-w-[15rem] translate-y-1 rounded-xl border border-primary/25 bg-card/90 p-3 text-left opacity-0 shadow-elevated backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100"
                >
                  <p className="text-xs font-semibold">{dept.name}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {dept.description}
                  </p>
                  <p className="mt-1.5 text-[10px] text-primary">
                    {dept.workflows.length} workflow{dept.workflows.length === 1 ? "" : "s"} · {dept.employeeCount} people
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Selected department workflow expansion */}
        <AnimatePresence>
          {selected && (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="relative mt-6 overflow-hidden"
            >
              <div className="space-y-4">
                {selected.workflows.map((wf) => (
                  <div key={wf.id} className="rounded-xl border border-border bg-background/60 p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{wf.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {wf.frequency} · saves {wf.timeSavedPerWeek}/week
                        </p>
                      </div>
                      <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                        {Math.round(wf.confidence * 100)}% confidence
                      </span>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      {wf.steps.map((step, j) => (
                        <div key={step} className="flex items-center gap-2 sm:flex-1">
                          <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.1 + j * 0.08 }}
                            className="w-full rounded-lg border border-border bg-card px-3 py-2.5 text-center"
                          >
                            <span className="font-mono text-[10px] text-primary">0{j + 1}</span>
                            <p className="mt-0.5 text-xs font-medium">{step}</p>
                          </motion.div>
                          {j < wf.steps.length - 1 && (
                            <motion.div
                              animate={{ scaleX: [1, 1.15, 1], opacity: [0.4, 1, 0.4] }}
                              transition={{ duration: 1.4, repeat: Infinity, delay: j * 0.1 }}
                              className="hidden h-px w-4 shrink-0 bg-primary/50 sm:block"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      )}

      {/* Summary strip */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Departments mapped", value: departments.length },
          { label: "Workflows discovered", value: ceoWorkflows },
          { label: "Roles identified", value: departments.reduce((s, d) => s + d.employeeCount, 0) || "—" },
          { label: "Confidence", value: analysis?.confidence ? `${Math.round(analysis.confidence * 100)}%` : "—" },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + i * 0.06 }}
          >
            <Card className="p-4">
              <p className="text-2xl font-semibold tracking-tight">{s.value}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{s.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
