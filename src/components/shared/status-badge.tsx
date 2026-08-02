import { Badge } from "@/components/ui/badge";
import type { DocumentStatus, AIEmployeeStatus, SimulationVerdict } from "@/types/domain";

type Status = DocumentStatus | AIEmployeeStatus | SimulationVerdict | "pending";

const STATUS_CONFIG: Record<
  string,
  { label: string; variant: "default" | "secondary" | "success" | "warning" | "danger" | "info" }
> = {
  queued: { label: "Queued", variant: "secondary" },
  extracting: { label: "Extracting", variant: "info" },
  indexed: { label: "Indexed", variant: "info" },
  analyzed: { label: "Analyzed", variant: "success" },
  failed: { label: "Failed", variant: "danger" },
  recommended: { label: "Recommended", variant: "secondary" },
  draft: { label: "Draft", variant: "secondary" },
  simulating: { label: "Simulating", variant: "info" },
  needs_review: { label: "Needs review", variant: "warning" },
  deployed: { label: "Deployed", variant: "success" },
  paused: { label: "Paused", variant: "secondary" },
  pass: { label: "Passed", variant: "success" },
  fail: { label: "Failed", variant: "danger" },
  pending: { label: "Pending", variant: "secondary" },
};

export function StatusBadge({ status }: { status: Status }) {
  const config = STATUS_CONFIG[status] ?? { label: status, variant: "secondary" as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
