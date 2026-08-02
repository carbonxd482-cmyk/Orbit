"use client";

import { cn } from "@/lib/utils";

export type ConfidenceLevel = "high" | "medium" | "low";

/** Map a 0–1 score to an honest High/Medium/Low evidence label. */
export function confidenceLevel(score: number | undefined | null): ConfidenceLevel {
  if (score === undefined || score === null || Number.isNaN(score)) return "low";
  if (score >= 0.8) return "high";
  if (score >= 0.6) return "medium";
  return "low";
}

const TONES: Record<ConfidenceLevel, string> = {
  high: "border-success/30 bg-success/10 text-success",
  medium: "border-warning/30 bg-warning/10 text-warning",
  low: "border-border bg-muted text-muted-foreground",
};

export function ConfidenceBadge({
  score,
  className,
}: {
  score: number | undefined | null;
  className?: string;
}) {
  const level = confidenceLevel(score);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize",
        TONES[level],
        className,
      )}
    >
      <span className="size-1 rounded-full bg-current" />
      {level} confidence
    </span>
  );
}
