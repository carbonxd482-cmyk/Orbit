"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ZoomIn, ZoomOut, Maximize, Network, X, FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { GRAPH_NODE_META } from "@/lib/mock-data";
import { useOrbit } from "@/providers/orbit-provider";
import { analysisToGraph } from "@/lib/orbit-client";
import type { MockGraphNode } from "@/lib/mock-data";

const NODE_COLORS: Record<MockGraphNode["type"], string> = {
  department: "var(--color-primary)",
  employee: "var(--color-success)",
  document: "var(--color-info)",
  workflow: "var(--color-warning)",
  software: "oklch(0.68 0.19 285)",
};

const NODE_SIZES: Record<MockGraphNode["type"], number> = {
  department: 34,
  employee: 26,
  document: 20,
  workflow: 24,
  software: 22,
};

const EDGE_COLORS: Record<string, string> = {
  reports_to: "rgba(79, 124, 255, 0.4)",
  owns: "rgba(34, 197, 94, 0.4)",
  contributes_to: "rgba(245, 158, 11, 0.4)",
  depends_on: "rgba(56, 189, 248, 0.4)",
};

export function KnowledgeGraphPage() {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState<MockGraphNode | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; panX: number; panY: number } | null>(null);
  const { analysis } = useOrbit();
  const router = useRouter();

  // REAL-DATA-ONLY: without an analysis, never fabricate a knowledge graph.
  // Only entities actually found in the documents are rendered.
  const isEmpty = !analysis;

  const graph = useMemo(
    () => (analysis ? analysisToGraph(analysis) : { nodes: [], edges: [] }),
    [analysis],
  );
  const nodes = graph.nodes;
  const edges = graph.edges;

  const handleWheel = (e: React.WheelEvent) => {
    const next = Math.min(2.2, Math.max(0.5, zoom - e.deltaY * 0.001));
    setZoom(next);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    dragRef.current = { startX: e.clientX, startY: e.clientY, panX: pan.x, panY: pan.y };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    setPan({
      x: dragRef.current.panX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.panY + (e.clientY - dragRef.current.startY),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const isConnected = (id: string) =>
    edges.some(
      (e) => (e.source === selected?.id && e.target === id) || (e.target === selected?.id && e.source === id),
    );

  if (isEmpty) {
    return (
      <div>
        <PageHeader
          title="Knowledge Graph"
          description="Departments, employees, documents, and the relationships between them."
        />
        <EmptyState
          icon={Network}
          title="No documents uploaded yet"
          description="Upload business documents to begin analysis — ORBIT will map what it finds in your files."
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
        title="Knowledge Graph"
        description="Departments, employees, documents, and the relationships between them."
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}>
              <ZoomOut className="size-4" />
              <span className="sr-only">Zoom out</span>
            </Button>
            <Button variant="outline" size="icon" onClick={() => setZoom((z) => Math.min(2.2, z + 0.2))}>
              <ZoomIn className="size-4" />
              <span className="sr-only">Zoom in</span>
            </Button>
            <Button variant="outline" size="sm" onClick={resetView}>
              <Maximize className="size-4" />
              Reset
            </Button>
          </div>
        }
      />

      {nodes.length === 0 ? (
        <EmptyState
          icon={Network}
          title="No entities found in your documents"
          description="The knowledge graph only shows departments, processes, software, employees, and documents that were actually found in your files."
          action={
            <Button size="sm" onClick={() => router.push("/uploads")}>
              <FileUp className="size-4" />
              Upload Files
            </Button>
          }
        />
      ) : (
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card/40">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-25" />
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/8 blur-[120px]" />

        {/* Canvas */}
        <div
          className="relative h-[640px] w-full cursor-grab touch-none select-none active:cursor-grabbing"
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <motion.svg
            viewBox="0 0 100 120"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMid meet"
            animate={{ scale: zoom }}
            style={{ x: pan.x, y: pan.y }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
          >
            {/* Edges */}
            {edges.map((edge) => {
              const source = nodes.find((n) => n.id === edge.source);
              const target = nodes.find((n) => n.id === edge.target);
              if (!source || !target) return null;
              const isHighlighted = selected !== null && (edge.source === selected.id || edge.target === selected.id);
              return (
                <motion.line
                  key={edge.id}
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={EDGE_COLORS[edge.relationship] ?? "rgba(148,163,184,0.3)"}
                  strokeWidth={isHighlighted ? 1.6 : 0.8}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{
                    pathLength: 1,
                    opacity: isHighlighted ? 1 : 0.6,
                    strokeWidth: isHighlighted ? 1.6 : 0.8,
                  }}
                  transition={{ duration: 0.9, delay: 0.15, ease: "easeInOut" }}
                  style={{ filter: isHighlighted ? "drop-shadow(0 0 4px rgba(79,124,255,0.8))" : "none" }}
                />
              );
            })}

            {/* Nodes */}
            {nodes.map((node, i) => {
              const color = NODE_COLORS[node.type];
              const size = NODE_SIZES[node.type];
              const isSelected = selected?.id === node.id;
              const isDimmed = selected !== null && !isConnected(node.id);
              return (
                <motion.g
                  key={node.id}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{
                    opacity: isDimmed ? 0.25 : 1,
                    scale: isSelected ? 1.25 : 1,
                  }}
                  transition={{ duration: 0.4, delay: 0.3 + i * 0.04, ease: "backOut" }}
                  style={{ cursor: "pointer" }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setSelected(isSelected ? null : node)}
                >
                  <motion.circle
                    cx={node.x}
                    cy={node.y}
                    r={size / 2}
                    fill="var(--color-card)"
                    stroke={color}
                    strokeWidth={isSelected ? 2 : 1}
                    style={{
                      filter: isSelected ? `drop-shadow(0 0 6px ${color})` : `drop-shadow(0 0 2px ${color})`,
                      transition: "filter 0.3s",
                    }}
                  />
                  <text
                    x={node.x}
                    y={node.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="fill-foreground font-medium"
                    fontSize={node.type === "department" ? 2.6 : 2}
                  >
                    {node.type === "department"
                      ? node.label.slice(0, 3)
                      : node.label
                          .split(" ")
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join("")}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + size / 2 + 4}
                    textAnchor="middle"
                    className="fill-muted-foreground"
                    fontSize={2.2}
                  >
                    {node.label}
                  </text>
                </motion.g>
              );
            })}
          </motion.svg>

          {/* Legend */}
          <div className="absolute bottom-4 left-4 flex flex-wrap gap-3 rounded-xl border border-border bg-card/80 px-4 py-3 backdrop-blur-md">
            {(Object.keys(GRAPH_NODE_META) as MockGraphNode["type"][]).map((type) => (
              <div key={type} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="size-2 rounded-full" style={{ background: NODE_COLORS[type] }} />
                {GRAPH_NODE_META[type].label}
              </div>
            ))}
          </div>

          {/* Selected node panel */}
          <AnimatePresence>
            {selected && (
              <motion.div
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 24 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-4 top-4 w-72 rounded-xl border border-border bg-card/95 p-5 backdrop-blur-md"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="flex size-8 items-center justify-center rounded-lg"
                      style={{ background: `${NODE_COLORS[selected.type]}22`, color: NODE_COLORS[selected.type] }}
                    >
                      <Network className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{selected.label}</p>
                      <p className="text-xs" style={{ color: NODE_COLORS[selected.type] }}>
                        {GRAPH_NODE_META[selected.type].label}
                      </p>
                    </div>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-muted-foreground transition-colors hover:text-foreground">
                    <X className="size-4" />
                    <span className="sr-only">Close</span>
                  </button>
                </div>

                <div className="mt-4 space-y-2">
                  {edges
                    .filter((e) => e.source === selected.id || e.target === selected.id)
                    .map((e) => {
                      const other = nodes.find((n) => n.id === (e.source === selected.id ? e.target : e.source));
                      return (
                        <div key={e.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2">
                          <span className="text-xs text-muted-foreground">{other?.label}</span>
                          <span className="rounded-full bg-background px-2 py-0.5 text-[10px]" style={{ color: EDGE_COLORS[e.relationship] }}>
                            {e.relationship.replace("_", " ")}
                          </span>
                        </div>
                      );
                    })}
                  {edges.filter((e) => e.source === selected.id || e.target === selected.id).length === 0 && (
                    <p className="text-xs text-muted-foreground">No direct relationships.</p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Hint */}
          <p className="absolute bottom-4 right-4 rounded-lg border border-border bg-card/80 px-3 py-1.5 text-[10px] text-muted-foreground backdrop-blur-md">
            Scroll to zoom · drag to pan · click nodes
          </p>
        </div>
      </div>
      )}

      {/* Footer stats */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Departments", value: nodes.filter((n) => n.type === "department").length },
          { label: "AI Employees", value: nodes.filter((n) => n.type === "employee").length },
          { label: "Documents", value: nodes.filter((n) => n.type === "document").length },
          { label: "Relationships", value: edges.length },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + i * 0.06 }}>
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
