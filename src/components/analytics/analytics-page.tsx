"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { BarChart3, FileUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import { EmptyState } from "@/components/shared/empty-state";
import { useOrbit } from "@/providers/orbit-provider";
import { analysisToAnalytics, type AnalyticsMetricView } from "@/lib/orbit-client";

/* ------------------------------------------------------------------ */
/*  Sparkline                                                          */
/* ------------------------------------------------------------------ */

function Sparkline({ data, color }: { data: number[]; color: string }) {
  // REAL-DATA-ONLY: no derived series → render nothing rather than a NaN dot.
  if (data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * 100;
      const y = 28 - ((v - min) / range) * 24;
      return `${x},${y}`;
    })
    .join(" ");
  const last = data[data.length - 1]!;
  const lastY = 28 - ((last - min) / range) * 24;

  return (
    <svg viewBox="0 0 100 30" className="h-8 w-full" preserveAspectRatio="none">
      <motion.polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
      />
      <circle cx="100" cy={lastY} r="2" fill={color} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  4-state metric card                                                */
/* ------------------------------------------------------------------ */

function MetricCard({ metric, index }: { metric: AnalyticsMetricView; index: number }) {
  const unknown = metric.status === "unknown";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06 }}
      whileHover={{ y: -3 }}
      className="h-full"
    >
      <Card
        className={cn(
          "flex h-full flex-col p-5 transition-shadow",
          unknown && "border-dashed",
        )}
      >
        <p className="text-sm text-muted-foreground">{metric.label}</p>

        {unknown ? (
          <div className="mt-3 flex flex-1 flex-col justify-center">
            <p className="text-sm font-medium text-muted-foreground">No data available</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground/70">
              {metric.suggestion}
            </p>
          </div>
        ) : (
          <>
            {metric.value !== null ? (
              <p className="mt-2 text-3xl font-semibold tracking-tight">
                <AnimatedCounter
                  value={metric.value}
                  prefix={metric.prefix ?? ""}
                  suffix={metric.suffix ?? ""}
                  decimals={metric.decimals ?? 0}
                />
              </p>
            ) : metric.display ? (
              <p className="mt-2 text-xl font-semibold tracking-tight">{metric.display}</p>
            ) : null}

            <div className="mt-2 flex flex-1 items-end justify-between gap-2">
              <Sparkline data={metric.spark} color="var(--color-primary)" />
            </div>
          </>
        )}
      </Card>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Weekly bar chart                                                   */
/* ------------------------------------------------------------------ */

function WeeklyChart({ data }: { data: { day: string; hours: number; docs: number }[] }) {
  // REAL-DATA-ONLY: no derivable weekly data → show honest empty state.
  if (data.length === 0) {
    return (
      <div className="flex h-44 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border">
        <p className="text-sm text-muted-foreground">No data available</p>
        <p className="text-xs text-muted-foreground/60">
          Documents don't break activity down by day — upload time-tracking data.
        </p>
      </div>
    );
  }
  const maxHours = Math.max(...data.map((d) => d.hours));
  return (
    <div className="flex h-44 items-end justify-between gap-2 sm:gap-3">
      {data.map((d, i) => (
        <div key={d.day} className="group flex flex-1 flex-col items-center gap-2">
          <span className="text-[10px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
            {d.hours}h
          </span>
          <div className="flex h-32 w-full items-end">
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: `${(d.hours / maxHours) * 100}%` }}
              transition={{ duration: 0.8, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] }}
              className="w-full rounded-t-md bg-gradient-to-t from-primary/40 to-primary transition-colors group-hover:from-primary/60 group-hover:to-info"
            />
          </div>
          <span className="text-[10px] text-muted-foreground">{d.day}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Donut                                                              */
/* ------------------------------------------------------------------ */

function AutomationDonut({
  breakdown,
}: {
  breakdown: { label: string; value: number; color: string }[] | null;
}) {
  // REAL-DATA-ONLY: automation rate not derivable → honest empty state.
  if (!breakdown || breakdown.length === 0) {
    return (
      <div className="flex h-44 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border">
        <p className="text-sm text-muted-foreground">No data available</p>
        <p className="text-center text-xs text-muted-foreground/60">
          Upload process documentation to estimate the automation mix.
        </p>
      </div>
    );
  }
  const total = breakdown.reduce((s, d) => s + d.value, 0);
  const R = 38;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const segments = breakdown.map((d) => {
    const dash = (d.value / total) * C;
    const seg = { ...d, dash, offset };
    offset += dash;
    return seg;
  });

  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 100 100" className="size-36 shrink-0 -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--color-border)" strokeWidth="10" />
        {segments.map((seg, i) => (
          <motion.circle
            key={seg.label}
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke={seg.color}
            strokeWidth="10"
            strokeLinecap="butt"
            strokeDasharray={`${seg.dash} ${C - seg.dash}`}
            strokeDashoffset={-seg.offset}
            initial={{ opacity: 0, strokeDasharray: `0 ${C}` }}
            animate={{ opacity: 1, strokeDasharray: `${seg.dash} ${C - seg.dash}` }}
            transition={{ duration: 0.9, delay: 0.2 + i * 0.15, ease: "easeOut" }}
          />
        ))}
        <text x="50" y="47" textAnchor="middle" className="rotate-90 fill-foreground text-[16px] font-semibold">
          {segments[0]!.value}%
        </text>
        <text x="50" y="58" textAnchor="middle" className="rotate-90 fill-muted-foreground text-[7px]">
          automated
        </text>
      </svg>
      <div className="space-y-2.5">
        {segments.map((d) => (
          <div key={d.label} className="flex items-center gap-2 text-sm">
            <span className="size-2.5 rounded-full" style={{ background: d.color }} />
            <span className="text-muted-foreground">{d.label}</span>
            <span className="ml-auto font-medium">{d.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function AnalyticsPage() {
  const { analysis } = useOrbit();
  const router = useRouter();

  // REAL-DATA-ONLY: without an analysis, never fabricate business metrics.
  if (!analysis) {
    return (
      <div>
        <PageHeader title="Analytics" description="What ORBIT has derived from your uploaded documents." />
        <EmptyState
          icon={BarChart3}
          title="No documents uploaded yet"
          description="Upload business documents to begin analysis — every value shown is grounded in your files."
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

  // The data hook pattern (hooks must not be called conditionally — this
  // component returns early above, so hooks live in child components).
  return <AnalyticsBody key={analysis.generatedAt} />;
}

function AnalyticsBody() {
  const { analysis } = useOrbit();
  const data = useMemo(() => analysisToAnalytics(analysis!), [analysis]);
  const metrics = data.metrics;

  return (
    <div>
      <PageHeader
        title="Analytics"
        description={`What ORBIT has derived from ${analysis?.business?.name || "your documents"}.`}
      />

      {/* 4-state metric tiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m, i) => (
          <MetricCard key={m.id} metric={m} index={i} />
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Weekly hours chart */}
        <Card className="p-5 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold">Hours saved this week</h3>
              <p className="text-xs text-muted-foreground">From your documents — when derivable</p>
            </div>
            <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
              {data.weekly.length > 0
                ? `${data.weekly.reduce((s, d) => s + d.hours, 0)}h total`
                : "No data"}
            </span>
          </div>
          <WeeklyChart data={data.weekly} />
        </Card>

        {/* Automation donut */}
        <Card className="p-5">
          <h3 className="mb-5 text-base font-semibold">Automation breakdown</h3>
          <AutomationDonut breakdown={data.breakdown} />
        </Card>
      </div>

    </div>
  );
}
