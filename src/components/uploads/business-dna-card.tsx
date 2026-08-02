"use client";

import { motion } from "framer-motion";
import {
  Building2,
  HeartPulse,
  Zap,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Cpu,
  Gauge,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import type { BusinessAnalysis } from "@/lib/ai/types";

function ScoreRing({
  value,
  color,
  label,
  icon: Icon,
}: {
  value: number | null;
  color: string;
  label: string;
  icon: typeof Zap;
}) {
  const R = 26;
  const C = 2 * Math.PI * R;
  const known = value !== null && value !== undefined;
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative">
        <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
          <circle cx="32" cy="32" r={R} fill="none" stroke="var(--color-border)" strokeWidth="5" />
          {known && (
            <motion.circle
              cx="32"
              cy="32"
              r={R}
              fill="none"
              stroke={color}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={C}
              initial={{ strokeDashoffset: C }}
              animate={{ strokeDashoffset: C - ((value as number) / 100) * C }}
              transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          {known ? <span className="text-sm font-semibold">{value}</span> : <span className="text-xs text-muted-foreground">—</span>}
        </div>
      </div>
      <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
        <Icon className="size-3" />
        {label}
      </span>
    </div>
  );
}

function Bar({ value, color }: { value: number | null; color: string }) {
  if (value === null || value === undefined) {
    return (
      <div className="flex items-center justify-between gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" />
        <span className="text-[10px] text-muted-foreground">No data available</span>
      </div>
    );
  }
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className="h-full rounded-full"
        style={{ background: color }}
      />
    </div>
  );
}

export function BusinessDnaCard({ analysis }: { analysis: BusinessAnalysis }) {
  const b = analysis.business;
  const isLive = analysis.provider === "gemini";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-card to-card p-6">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-primary/15 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full bg-info/10 blur-3xl"
        />

        <div className="relative">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-xl border border-primary/30 bg-primary/15">
                <Building2 className="size-5 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold tracking-tight">{b.name || "Your company"}</h3>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                      isLive ? "bg-success/15 text-success" : "bg-warning/15 text-warning",
                    )}
                  >
                    <Sparkles className="size-3" />
                    {isLive ? "Gemini live" : "Demo mode"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {b.industry || "Industry not stated"} · {b.size || "Size not stated"}
                  {analysis.confidence > 0 ? ` · ${Math.round(analysis.confidence * 100)}% confidence` : ""}
                </p>
              </div>
            </div>
            <span className="rounded-full border border-border bg-background/60 px-2.5 py-1 text-[10px] text-muted-foreground">
              Business DNA
            </span>
          </div>

          {/* Scores — null renders honestly as "—" instead of a guessed value */}
          <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-border bg-background/50 p-4 backdrop-blur-sm sm:justify-start sm:gap-10">
            <ScoreRing value={b.healthScore} color="var(--color-success)" label="Health" icon={HeartPulse} />
            <ScoreRing value={b.automationReadiness} color="var(--color-primary)" label="AI Ready" icon={Gauge} />
            <ScoreRing value={b.knowledgeConfidence} color="var(--color-info)" label="Knowledge" icon={Cpu} />
            <div className="flex flex-col items-center gap-1.5">
              {b.annualSavingsEstimate > 0 ? (
                <p className="flex items-center gap-1 text-lg font-semibold text-success">
                  <TrendingUp className="size-4" />
                  <AnimatedCounter value={b.annualSavingsEstimate} prefix="$" />
                </p>
              ) : (
                <p className="text-sm font-medium text-muted-foreground">No data available</p>
              )}
              <span className="text-[10px] text-muted-foreground">savings / year</span>
            </div>
          </div>

          {/* Executive summary + KPIs */}
          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{b.executiveSummary}</p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {b.kpis.length > 0 ? (
              b.kpis.slice(0, 8).map((k) => (
                <span
                  key={k.label}
                  className="rounded-md border border-border bg-background/60 px-2 py-1 text-[10px] text-muted-foreground"
                >
                  <span className="font-semibold text-foreground">{k.value}</span> {k.label}
                </span>
              ))
            ) : (
              <span className="text-xs text-muted-foreground">No KPIs found in the documents.</span>
            )}
          </div>

          {/* Readiness + pain points */}
          <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Zap className="size-3.5 text-primary" />
                Automation readiness
              </p>
              <Bar value={b.automationReadiness} color="var(--color-primary)" />
              <p className="mt-3 text-xs font-medium text-muted-foreground">Top pain points</p>
              <ul className="mt-1.5 space-y-1.5">
                {b.painPoints.slice(0, 4).map((p) => (
                  <li key={p} className="flex items-start gap-2 text-xs text-muted-foreground">
                    <span className="mt-1 size-1 shrink-0 rounded-full bg-warning" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <AlertTriangle className="size-3.5 text-warning" />
                Business risks
              </p>
              <div className="space-y-2">
                {b.risks.slice(0, 3).map((r) => (
                  <div key={r.title} className="rounded-lg border border-border bg-background/50 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-medium">{r.title}</p>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[9px] font-medium uppercase",
                          r.severity === "high" && "bg-warning/15 text-warning",
                          r.severity === "medium" && "bg-info/15 text-info",
                          r.severity === "low" && "bg-muted text-muted-foreground",
                        )}
                      >
                        {r.severity}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{r.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
