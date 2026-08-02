"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  FileText,
  Download,
  Building2,
  HeartPulse,
  Gauge,
  TrendingUp,
  AlertTriangle,
  ListChecks,
  Compass,
  Loader2,
  FileUp,
  FileStack,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { useOrbit } from "@/providers/orbit-provider";
import { fetchReport } from "@/lib/orbit-client";
import type { ExecutiveReportData } from "@/lib/ai/types";

function SectionTitle({
  icon: Icon,
  children,
  tone = "text-primary",
}: {
  icon: typeof FileText;
  children: React.ReactNode;
  tone?: string;
}) {
  return (
    <h2 className={cn("mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider", tone)}>
      <Icon className="size-4" />
      {children}
    </h2>
  );
}

export function ReportPage() {
  const { analysis } = useOrbit();
  const router = useRouter();
  const [report, setReport] = useState<ExecutiveReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const res = await fetchReport(analysis);
      setReport(res.report as ExecutiveReportData);
    } catch {
      // REAL-DATA-ONLY: never fabricate a report — show Retry.
      setFailed(true);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [analysis]);

  useEffect(() => {
    // REAL-DATA-ONLY: without an analysis, don't fabricate a report.
    if (!analysis) {
      setLoading(false);
      setReport(null);
      return;
    }
    void load();
  }, [analysis, load]);

  // REAL-DATA-ONLY empty state: no documents analyzed yet.
  if (!analysis) {
    return (
      <div>
        <div className="mb-5">
          <h1 className="text-xl font-semibold tracking-tight">Executive Report</h1>
          <p className="text-sm text-muted-foreground">
            A board-ready summary of your business, generated from your uploaded documents.
          </p>
        </div>
        <EmptyState
          icon={FileStack}
          title="No documents uploaded yet"
          description="Upload business documents to begin analysis and generate your executive report."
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

  if (failed) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <AlertTriangle className="size-6 text-warning" />
          <p className="text-sm">Analysis failed.</p>
          <Button size="sm" variant="outline" onClick={() => void load()}>
            <RotateCcw className="size-4" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (loading || !report) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-primary" />
          <p className="text-sm">Preparing Executive Report…</p>
        </div>
      </div>
    );
  }

  const b = report.business;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Executive Report</h1>
          <p className="text-sm text-muted-foreground">
            {b.name || "Company name not stated"} · {b.industry || "industry not stated"} · {new Date().toLocaleDateString()}
          </p>
        </div>
        <Button onClick={() => window.print()}>
          <Download className="size-4" />
          Download PDF
        </Button>
      </div>

      {/* Executive summary + scores */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-card to-card p-6">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary/15">
                <Building2 className="size-4 text-primary" />
              </div>
              <div>
                <p className="text-base font-semibold">{b.name || "Your company"}</p>
                <p className="text-xs text-muted-foreground">
                  {b.size || "Business size not stated in documents"}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{b.executiveSummary || "No summary available."}</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Health", value: b.healthScore, icon: HeartPulse, color: "text-success" },
              { label: "AI Ready", value: b.automationReadiness, icon: Gauge, color: "text-primary" },
              { label: "Knowledge", value: b.knowledgeConfidence, icon: Compass, color: "text-info" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl border border-border bg-background/60 p-3 text-center">
                <s.icon className={cn("mx-auto size-4", s.color)} />
                <p className="mt-1.5 text-xl font-semibold">
                  {s.value !== null && s.value !== undefined ? s.value : "—"}
                </p>
                <p className="text-[10px] text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Estimated savings — shown with a clear "No data available" when the
          documents don't support a figure */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <TrendingUp className="size-4 text-success" />
            Estimated annual savings
          </div>
          {report.savings > 0 ? (
            <p className="mt-2 text-3xl font-semibold tracking-tight text-success">
              ${report.savings.toLocaleString()}
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">No data available</p>
          )}
          <p className="mt-1 text-[10px] text-muted-foreground/70">
            Calculated from workflow hours and labor costs found in your documents.
          </p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Building2 className="size-4 text-primary" />
            Departments found
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight">
            {report.departments.length > 0 ? report.departments.length : "—"}
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground/70">Mentioned in your documents</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileText className="size-4 text-primary" />
            Workflows discovered
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight">
            {report.workflows.length > 0 ? report.workflows.length : "—"}
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground/70">Found in your documents</p>
        </Card>
      </div>

      {/* Workflow breakdown */}
      <Card className="mt-4 p-5">
        <SectionTitle icon={FileText}>Workflow breakdown</SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="pb-2 pr-4 font-medium">Workflow</th>
                <th className="pb-2 pr-4 font-medium">Department</th>
                <th className="pb-2 font-medium">Automation</th>
              </tr>
            </thead>
            <tbody>
              {report.workflows.length ? (
                report.workflows.map((w) => (
                  <tr key={w.name} className="border-b border-border/50 last:border-0">
                    <td className="py-2.5 pr-4 font-medium">{w.name}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">{w.department}</td>
                    <td className="py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${w.automationScore}%` }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className="h-full rounded-full bg-gradient-to-r from-primary to-info"
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">{w.automationScore}/100</span>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="py-3 text-xs text-muted-foreground">
                    No workflows discovered in the documents.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Recommendations + priority matrix + roadmap */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle icon={ListChecks}>Recommendations</SectionTitle>
          <ol className="space-y-2">
            {report.recommendations.length ? (
              report.recommendations.map((r, i) => (
                <li key={r} className="flex items-start gap-3 text-sm">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
                    {i + 1}
                  </span>
                  {r}
                </li>
              ))
            ) : (
              <li className="text-sm text-muted-foreground">Upload more documents to generate recommendations.</li>
            )}
          </ol>
        </Card>

        <Card className="p-5">
          <SectionTitle icon={Compass}>Priority matrix</SectionTitle>
          <div className="grid grid-cols-2 gap-2">
            {(["Quick wins", "Big bets", "Fill-ins", "Thankless tasks"] as const).map((quadrant) => (
              <div key={quadrant} className="rounded-xl border border-border bg-background/60 p-3">
                <p className="text-xs font-semibold text-primary">{quadrant}</p>
                <ul className="mt-2 space-y-1.5">
                  {report.priorityMatrix
                    .filter((p) => p.quadrant === quadrant)
                    .map((p) => (
                      <li key={p.item} className="text-[11px] text-muted-foreground">
                        · {p.item}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {report.roadmap.length > 0 && (
        <Card className="mt-4 p-5">
          <SectionTitle icon={TrendingUp}>Roadmap</SectionTitle>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {report.roadmap.map((phase) => (
              <div key={phase.phase} className="rounded-xl border border-border bg-background/60 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold">{phase.phase}</p>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary">
                    {phase.weeks} weeks
                  </span>
                </div>
                <ul className="mt-2 space-y-1">
                  {phase.items.map((item) => (
                    <li key={item} className="text-[11px] text-muted-foreground">
                      · {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
