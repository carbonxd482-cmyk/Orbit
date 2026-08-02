"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { FileStack, Waypoints, Bot, Clock, FileUp } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { MetricCard } from "@/components/dashboard/metric-card";
import { RecentUploads } from "@/components/dashboard/recent-uploads";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { SuggestedActions } from "@/components/dashboard/suggested-actions";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { useOrbit } from "@/providers/orbit-provider";
import { topWorkflows } from "@/lib/orbit-client";

export default function DashboardPage() {
  const { analysis } = useOrbit();
  const router = useRouter();

  // REAL-DATA-ONLY: every card derives from the single shared analysis object.
  const topWfs = useMemo(() => (analysis ? topWorkflows(analysis, 3) : []), [analysis]);

  const events = useMemo(() => {
    if (!analysis) return [];
    const at = analysis.generatedAt;
    const list = [
      { description: `Analysis run completed — ${analysis.documents.length} document(s) processed`, timestamp: at },
    ];
    if (analysis.workflows.length > 0) {
      list.push({ description: `${analysis.workflows.length} workflows discovered in your documents`, timestamp: at });
    }
    if (analysis.employees.length > 0) {
      list.push({ description: `${analysis.employees.length} AI Employee(s) generated from confirmed workflows`, timestamp: at });
    }
    return list;
  }, [analysis]);

  const actions = useMemo(() => {
    if (!analysis) {
      return [
        { title: "Upload your business documents", description: "SOPs, invoices, emails, HR files — ORBIT reads them to build your analysis." },
        { title: "Run the sample upload to explore", description: "See how ORBIT extracts workflows from a realistic document set." },
      ];
    }
    const list: { title: string; description: string }[] = [];
    if (topWfs[0]) {
      list.push({
        title: `Review "${topWfs[0].name}"`,
        description: `${topWfs[0].automationScore}/100 automation score — found in ${topWfs[0].sourceDocument ?? "your documents"}.`,
      });
    }
    if (analysis.employees.length > 0) {
      list.push({
        title: `Simulate "${analysis.employees[0]!.name}"`,
        description: "Run a simulation to validate the workflow before deployment.",
      });
    }
    if (list.length === 0) {
      list.push({
        title: "Upload more documents",
        description: "No workflows were found in the current files — more documents will improve the analysis.",
      });
    }
    return list;
  }, [analysis, topWfs]);

  const hoursMetric = analysis?.metrics?.find((m) => m.id === "hoursSaved") ?? null;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description={
          analysis
            ? `An at-a-glance view of ${analysis.business.name || "your workspace"} — grounded in ${analysis.documents.length} document(s).`
            : "An at-a-glance view of this workspace."
        }
      />

      {!analysis ? (
        <>
          <EmptyState
            icon={FileStack}
            title="No documents analyzed yet"
            description="Upload business documents to begin analysis. Every value shown on this dashboard is grounded in your files — never guessed."
            action={
              <Button size="sm" onClick={() => router.push("/uploads")}>
                <FileUp className="size-4" />
                Upload Files
              </Button>
            }
          />
        </>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              label="Documents processed"
              value={String(analysis.documents.length)}
              icon={FileStack}
              trend={{ value: "extracted from your files", direction: "flat" }}
            />
            <MetricCard
              label="Workflows discovered"
              value={String(analysis.workflows.length)}
              icon={Waypoints}
              trend={{ value: "each backed by document evidence", direction: "flat" }}
            />
            <MetricCard
              label="AI Employees"
              value={String(analysis.employees.length)}
              icon={Bot}
              trend={{ value: "one per confirmed workflow", direction: "flat" }}
            />
            <MetricCard
              label="Estimated time saved"
              value={hoursMetric && hoursMetric.status !== "unknown" && hoursMetric.value ? hoursMetric.value : "No data"}
              icon={Clock}
              trend={{
                value: hoursMetric && hoursMetric.status !== "unknown" ? "Calculated from workflows" : "Requires workflow volume data",
                direction: "flat",
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <RecentUploads
                documents={analysis.documents.map((d) => ({ name: d.name, type: d.type, pages: d.pages ?? 0 }))}
              />
            </div>
            <SuggestedActions actions={actions} />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4">
            <RecentActivity events={events} />
          </div>
        </>
      )}
    </div>
  );
}
