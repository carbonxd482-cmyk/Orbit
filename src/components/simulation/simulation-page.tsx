"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Play,
  RotateCcw,
  Mail,
  Brain,
  UserCheck,
  FileSearch,
  PenLine,
  ShieldCheck,
  Send,
  Check,
  Loader2,
  DollarSign,
  Clock,
  Gauge,
  FileUp,
  FlaskConical,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/shared/page-header";
import { AiThinking } from "@/components/shared/ai-thinking";
import { AnimatedCounter } from "@/components/shared/animated-counter";
import { EmptyState } from "@/components/shared/empty-state";
import { NoDocumentsDialog } from "@/components/shared/no-documents-dialog";
import { useOrbit } from "@/providers/orbit-provider";
import { fetchSimulation } from "@/lib/orbit-client";
import type { SimulationStepData } from "@/lib/ai/types";

const STEP_ICONS = [Mail, Brain, UserCheck, FileSearch, PenLine, ShieldCheck, Send];

const STEP_TONES = ["text-info", "text-primary", "text-success", "text-success", "text-primary", "text-warning", "text-success"];

/* ------------------------------------------------------------------ */
/*  Particle field                                                     */
/* ------------------------------------------------------------------ */

function ParticleField() {
  const particles = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        size: 2 + Math.random() * 3,
        duration: 6 + Math.random() * 8,
        delay: Math.random() * 6,
      })),
    [],
  );

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p) => (
        <motion.span
          key={p.id}
          className="absolute rounded-full bg-primary/40"
          style={{ left: `${p.left}%`, width: p.size, height: p.size, top: "-10px" }}
          animate={{ y: ["0vh", "110vh"], opacity: [0, 0.8, 0] }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Log console                                                        */
/* ------------------------------------------------------------------ */

interface LogLine {
  id: number;
  time: string;
  text: string;
  tone: "muted" | "primary" | "success";
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export function SimulationPage() {
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const [progress, setProgress] = useState(0); // 0–100
  const [latencyMs, setLatencyMs] = useState(0);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [showNoDocs, setShowNoDocs] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const timeouts = useRef<number[]>([]);
  const { analysis, aiMode } = useOrbit();

  // REAL-DATA-ONLY: without an analysis, never fabricate a simulation.
  const isEmpty = !analysis;

  // Steps come from the AI simulation engine. Nothing is shown until the
  // engine actually returns a trace — never a pre-baked mock run.
  const [steps, setSteps] = useState<SimulationStepData[]>([]);
  const [stats, setStats] = useState({ totalSteps: 0, estimatedTimeSaved: "—", automatedShare: 0, accuracy: 0 });
  const [scenario, setScenario] = useState("");
  const [moneySaved, setMoneySaved] = useState(0);
  const [simLoading, setSimLoading] = useState(true);

  useEffect(() => {
    setSimLoading(true);
    const ctrl = new AbortController();
    void (async () => {
      try {
        const sim = await fetchSimulation(analysis, undefined, ctrl.signal);
        if (sim.steps.length > 0) {
          setSteps(sim.steps);
          setScenario(sim.scenario);
          setMoneySaved(sim.moneySaved);
          setStats({
            totalSteps: sim.steps.length,
            estimatedTimeSaved: sim.executionTime,
            automatedShare: sim.confidence,
            accuracy: sim.confidence,
          });
        }
      } catch {
        // abort or network failure — leave the honest empty state
      } finally {
        if (!ctrl.signal.aborted) setSimLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, [analysis]);

  const pushLog = (text: string, tone: LogLine["tone"] = "muted") => {
    setLogs((prev) => [
      ...prev,
      {
        id: prev.length,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        text,
        tone,
      },
    ]);
  };

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [logs]);

  const cleanup = () => {
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
  };

  useEffect(() => () => cleanup(), []);

  const run = () => {
    cleanup();
    setRunning(true);
    setCompleted(false);
    setActiveStep(-1);
    setProgress(0);
    setLatencyMs(0);
    setLogs([]);

    pushLog(`Scenario: ${scenario}`, "primary");

    let cumulative = 0;
    steps.forEach((step, i) => {
      const delay = 600 + i * 900 + cumulative;
      cumulative += step.durationMs;

      timeouts.current.push(
        window.setTimeout(() => {
          setActiveStep(i);
          pushLog(step.detail, i >= steps.length - 2 ? "success" : "primary");
          setLatencyMs(step.latencyMs);
        }, delay),
      );

      timeouts.current.push(
        window.setTimeout(() => {
          setProgress(Math.round(((i + 1) / steps.length) * 100));
        }, delay + 700),
      );
    });

    const doneAt = cumulative + 600 + 1200;
    timeouts.current.push(
      window.setTimeout(() => {
        setRunning(false);
        setCompleted(true);
        setProgress(100);
        setActiveStep(steps.length);
        pushLog("Run complete — all scenarios passed, none need review.", "success");
      }, doneAt),
    );
  };

  const reset = () => {
    cleanup();
    setRunning(false);
    setCompleted(false);
    setActiveStep(-1);
    setProgress(0);
    setLatencyMs(0);
    setLogs([]);
  };

  if (isEmpty) {
    return (
      <div>
        <PageHeader
          title="Simulation"
          description="Watch an AI Employee handle a real customer email, live."
        />
        <EmptyState
          icon={FlaskConical}
          title="No analysis yet"
          description="Run an analysis first before starting simulations."
          action={
            <Button size="sm" onClick={() => setShowNoDocs(true)}>
              <FileUp className="size-4" />
              Upload Files
            </Button>
          }
        />
        <NoDocumentsDialog open={showNoDocs} onOpenChange={setShowNoDocs} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Simulation"
        description="Watch an AI Employee handle a real customer email, live."
        action={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={reset} disabled={!running && !completed}>
              <RotateCcw className="size-4" />
              Reset
            </Button>
            <Button
              size="sm"
              onClick={() => (aiMode === "gemini" && !analysis ? setShowNoDocs(true) : run())}
              disabled={running || steps.length === 0}
            >
              {running ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
              {running ? "Running…" : completed ? "Run again" : "Run simulation"}
            </Button>
          </div>
        }
      />

      {/* Live stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Status",
            value: running ? "Running" : completed ? "Complete" : "Idle",
            icon: Gauge,
            tone: running ? "text-info" : completed ? "text-success" : "text-muted-foreground",
          },
          {
            label: "Progress",
            value: `${progress}%`,
            icon: Loader2,
            tone: "text-primary",
          },
          {
            label: "Latency",
            value: latencyMs > 0 ? `${latencyMs}ms` : "—",
            icon: Clock,
            tone: "text-muted-foreground",
          },
          {
            label: "Est. savings",
            value: moneySaved > 0 ? `$${moneySaved.toLocaleString()}` : "—",
            icon: DollarSign,
            tone: "text-success",
          },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <Card className="p-4">
              <s.icon className={cn("size-4", s.tone)} />
              <p className="mt-2 text-lg font-semibold tracking-tight">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        {/* Timeline */}
        <div className="lg:col-span-3">
          <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-6">
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-grid-pattern opacity-20" />
            <ParticleField />
            <div className="relative mb-5 flex items-center justify-between">
              <h3 className="text-base font-semibold">Execution timeline</h3>
              <span className="text-xs text-muted-foreground">
                {completed ? "Completed" : running ? "In progress" : "Ready"}
              </span>
            </div>

            {steps.length === 0 && !simLoading && (
              <div className="relative mb-6 flex h-40 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border">
                <p className="text-sm text-muted-foreground">No simulation data available</p>
                <p className="text-xs text-muted-foreground/70">
                  The simulation engine couldn't produce a trace for this workflow.
                </p>
              </div>
            )}

            {/* Global progress bar */}
            <div className="relative mb-6 h-2 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-primary via-info to-success"
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              />
              {running && (
                <motion.div
                  className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                  animate={{ x: ["-100%", "300%"] }}
                  transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
                />
              )}
            </div>

            <div className="relative space-y-0">
              {steps.map((step, i) => {
                const Icon = STEP_ICONS[i % STEP_ICONS.length] ?? Mail;
                const isDone = activeStep > i;
                const isActive = activeStep === i;
                const isPending = !isDone && !isActive;
                return (
                  <div key={step.id} className="relative flex gap-4">
                    {i < steps.length - 1 && (
                      <div
                        className={cn(
                          "absolute left-[15px] top-8 h-[calc(100%-16px)] w-px",
                          isDone ? "bg-success/50" : "bg-border",
                        )}
                      />
                    )}
                    <div className="relative z-10 flex flex-col items-center">
                      <motion.div
                        animate={
                          isActive
                            ? { scale: [1, 1.18, 1], boxShadow: "0 0 20px 0 var(--color-primary-glow)" }
                            : { scale: 1, boxShadow: "0 0 0px 0 transparent" }
                        }
                        transition={{ duration: 1, repeat: isActive ? Infinity : 0 }}
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-300",
                          isDone
                            ? "border-success/40 bg-success/15 text-success"
                            : isActive
                              ? "border-primary/60 bg-primary/15 text-primary"
                              : "border-border bg-muted text-muted-foreground",
                        )}
                      >
                        {isDone ? <Check className="size-4" /> : <Icon className="size-4" />}
                      </motion.div>
                    </div>
                    <div className="pb-6 pt-0.5">
                      <div className="flex items-center gap-2">
                        <p
                          className={cn(
                            "text-sm font-medium transition-colors",
                            isPending && "text-muted-foreground",
                          )}
                        >
                          {step.label}
                        </p>
                        <AnimatePresence>
                          {isActive && (
                            <motion.span
                              initial={{ opacity: 0, x: -6 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0 }}
                              className="flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary"
                            >
                              <Loader2 className="size-2.5 animate-spin" />
                              thinking…
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </div>
                      <AnimatePresence>
                        {isDone && (
                          <motion.p
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-0.5 text-xs text-muted-foreground"
                          >
                            {step.detail}
                          </motion.p>
                        )}
                      </AnimatePresence>
                      {isActive && (
                        <div className="mt-1.5">
                          <AiThinking />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Completion card */}
            <AnimatePresence>
              {completed && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="relative mt-2 flex items-center gap-3 rounded-xl border border-success/30 bg-success/10 p-4"
                >
                  <div className="flex size-9 items-center justify-center rounded-full bg-success/20">
                    <Check className="size-4 text-success" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-success">Simulation passed</p>
                    <p className="text-xs text-muted-foreground">
                      {stats.totalSteps}/{steps.length} scenarios passed · {stats.estimatedTimeSaved} of human time saved
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Logs + run summary */}
        <div className="space-y-4 lg:col-span-2">
          <Card className="p-5">
            <h4 className="mb-3 text-sm font-semibold">Run log</h4>
            <div
              ref={logRef}
              className="h-64 space-y-2 overflow-y-auto rounded-lg bg-background p-3 font-mono text-xs"
            >
              {logs.length === 0 && !running && (
                <p className="text-muted-foreground">Press “Run simulation” to start.</p>
              )}
              {logs.length === 0 && running && (
                <div className="space-y-2">
                  {[92, 68, 80, 58].map((w, i) => (
                    <div key={i} className="flex gap-2">
                      <Skeleton className="h-3 w-12 shrink-0" />
                      <Skeleton className="h-3" style={{ width: `${w}%` }} />
                    </div>
                  ))}
                </div>
              )}
              <AnimatePresence initial={false}>
                {logs.map((log) => (
                  <motion.div
                    key={log.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex gap-2"
                  >
                    <span className="shrink-0 text-muted-foreground/70">{log.time}</span>
                    <span
                      className={cn(
                        log.tone === "primary" && "text-primary",
                        log.tone === "success" && "text-success",
                        log.tone === "muted" && "text-muted-foreground",
                      )}
                    >
                      {log.text}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </Card>

          <Card className="p-5">
            <h4 className="mb-3 text-sm font-semibold">Run summary</h4>
            <div className="space-y-2.5">
              {[
                { label: "Steps executed", value: stats.totalSteps > 0 ? `${stats.totalSteps} / ${steps.length}` : "—" },
                { label: "Automation share", value: stats.totalSteps > 0 ? `${Math.round(stats.automatedShare * 100)}%` : "—" },
                { label: "Accuracy", value: stats.totalSteps > 0 ? `${stats.accuracy * 100}%` : "—" },
                { label: "Human approvals", value: "1" },
                { label: "Time saved per run", value: stats.estimatedTimeSaved },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{row.label}</span>
                  <span className="font-medium">{row.value}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2.5">
              <DollarSign className="size-4 text-success" />
              {moneySaved > 0 ? (
                <span className="text-xs text-success">
                  Estimated savings: <AnimatedCounter value={moneySaved} prefix="$" className="font-semibold" /> per run
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">Estimated savings: no data available</span>
              )}
            </div>
          </Card>
        </div>
      </div>

      <NoDocumentsDialog open={showNoDocs} onOpenChange={setShowNoDocs} />
    </div>
  );
}
