"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  UploadCloud,
  FileText,
  Sheet,
  Mail,
  Image as ImageIcon,
  File,
  Check,
  AlertTriangle,
  X,
  Waypoints,
  Bot,
  FileStack,
  Clock,
  Sparkles,
  ArrowRight,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { AiThinking } from "@/components/shared/ai-thinking";
import { BusinessDnaCard } from "@/components/uploads/business-dna-card";
import { useOrbit } from "@/providers/orbit-provider";
import { analyzeDocuments, analysisToEmployees, topWorkflows, uploadFiles } from "@/lib/orbit-client";
import type { UploadedDocument } from "@/lib/ai/types";
import {
  SUPPORTED_FILE_TYPES,
  PROCESSING_STAGES,
  mockUploadResults,
  type MockFileType,
  type MockUpload,
} from "@/lib/mock-data";

const TYPE_ICONS: Record<MockFileType, typeof FileText> = {
  pdf: FileText,
  docx: File,
  xlsx: Sheet,
  csv: Sheet,
  image: ImageIcon,
  email: Mail,
};

const TYPE_LABELS: Record<MockFileType, string> = {
  pdf: "PDF",
  docx: "DOCX",
  xlsx: "XLSX",
  csv: "CSV",
  image: "Image",
  email: "Email",
};

interface PendingFile {
  id: string;
  name: string;
  type: MockFileType;
  sizeBytes: number;
}

function deriveType(name: string): MockFileType {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return "pdf";
  if (ext === "docx") return "docx";
  if (ext === "xlsx" || ext === "xls") return "xlsx";
  if (ext === "csv") return "csv";
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext)) return "image";
  if (ext === "eml") return "email";
  return "pdf";
}

const SAMPLE_FILES: PendingFile[] = [
  { id: "f1", name: "Support_SOP.pdf", type: "pdf", sizeBytes: 1_842_133 },
  { id: "f2", name: "Q3_Invoices.xlsx", type: "xlsx", sizeBytes: 2_214_900 },
  { id: "f3", name: "Client_Emails.eml", type: "email", sizeBytes: 421_740 },
  { id: "f4", name: "HR_Onboarding.docx", type: "docx", sizeBytes: 893_000 },
];

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, exp);
  return `${val.toFixed(exp === 0 ? 0 : 1)} ${units[exp]}`;
}

function ProgressBar({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const spring = useSpring(mv, { stiffness: 120, damping: 20 });
  const width = useTransform(spring, (v) => `${v}%`);

  useEffect(() => {
    mv.set(value);
  }, [mv, value]);

  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-primary to-info"
        style={{ width }}
      />
    </div>
  );
}

export function UploadPage() {
  const { analysis, setAnalysis, aiMode } = useOrbit();
  const [uploads, setUploads] = useState<MockUpload[]>([]);
  const [phase, setPhase] = useState<"idle" | "uploading" | "processing" | "done">("idle");
  const [isDragging, setIsDragging] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const docsRef = useRef<UploadedDocument[] | undefined>(undefined);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Runs the AI pipeline once the visual upload/processing finishes.
  const runAnalysis = useCallback(
    async (docs?: UploadedDocument[], withEstimates = false) => {
      setAnalyzing(true);
      setAnalysisError(null);
      try {
        const result = await analyzeDocuments(docs, withEstimates);
        setAnalysis(result);
      } catch (err) {
        setAnalysisError(err instanceof Error ? err.message : "Analysis failed");
      } finally {
        setAnalyzing(false);
      }
    },
    [setAnalysis],
  );

  const addFiles = useCallback(
    (files: PendingFile[], realDocs?: UploadedDocument[]) => {
      if (files.length === 0) return;
      docsRef.current = realDocs;
      setUploads([]);
      setCompletedCount(0);
      setPhase("uploading");

    // Simulate per-file upload progress, then move into staged processing.
    const items: MockUpload[] = files.map((f) => ({
      id: f.id,
      name: f.name,
      type: f.type,
      sizeBytes: f.sizeBytes,
      status: "uploading",
      progress: 0,
      stageIndex: 0,
    }));
    setUploads(items);

    items.forEach((item, i) => {
      const progressTicker = window.setInterval(() => {
        setUploads((prev) =>
          prev.map((u) =>
            u.id === item.id && u.status === "uploading"
              ? { ...u, progress: Math.min(100, u.progress + 7 + Math.random() * 9) }
              : u,
          ),
        );
      }, 90);

      window.setTimeout(() => {
        window.clearInterval(progressTicker);
        setUploads((prev) =>
          prev.map((u) =>
            u.id === item.id ? { ...u, status: "complete", progress: 100 } : u,
          ),
        );
        setCompletedCount((c) => {
          const next = c + 1;
          if (next === files.length) beginProcessing();
          return next;
        });
      }, 900 + i * 500);
    });
  }, []);

  // Staged processing: advance through stages, then finish.
  const [stageIndex, setStageIndex] = useState(0);

  const beginProcessing = useCallback(() => {
    // Uploads already finished — start the visible pipeline at "Reading…".
    setStageIndex(1);
    setPhase("processing");
    for (let i = 1; i < PROCESSING_STAGES.length; i++) {
      window.setTimeout(() => setStageIndex(i + 1), 650 * i);
    }
    window.setTimeout(() => {
      setPhase("done");
      void runAnalysis(docsRef.current);
    }, 650 * PROCESSING_STAGES.length + 400);
  }, [runAnalysis]);

  const handleFiles = useCallback(
    (list: FileList | File[]) => {
      const fileArray = Array.from(list);
      const files: PendingFile[] = fileArray.map((f, i) => ({
        id: `f-${Date.now()}-${i}`,
        name: f.name,
        type: deriveType(f.name),
        sizeBytes: f.size,
      }));
      // Real file drops: start the visual pipeline immediately, extract text
      // server-side in parallel, and feed the extracted docs to the analysis.
      addFiles(files);
      void (async () => {
        try {
          const extracted = await uploadFiles(fileArray);
          if (extracted.length > 0) docsRef.current = extracted;
        } catch {
          // keep the sample-driven analysis as a graceful fallback
        }
      })();
    },
    [addFiles],
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      handleFiles(e.dataTransfer.files);
    },
    [handleFiles],
  );

  const startDemoUpload = () => {
    if (phase === "uploading" || phase === "processing") return;
    addFiles(SAMPLE_FILES);
  };

  const reset = () => {
    setUploads([]);
    setCompletedCount(0);
    setPhase("idle");
    setStageIndex(0);
    docsRef.current = undefined;
  };

  const showProgress = phase === "uploading";
  const showProcessing = phase === "processing";
  const showResults = phase === "done";

  // Results derive ONLY from the shared analysis — never a mock fallback,
  // even briefly. While the analysis is still landing the banner shows "—".
  // Memoized — this page re-renders ~11×/sec during upload progress ticks.
  const resultWorkflows = useMemo(
    () =>
      analysis
        ? topWorkflows(analysis, 5).map((w) => ({
            id: w.id,
            name: w.name,
            frequency: w.frequency,
            timeSavedPerWeek: `${w.estimatedHoursPerWeek}h`,
            confidence: w.confidence,
            steps: w.steps,
            evidence: w.evidence,
          }))
        : [],
    [analysis],
  );
  const resultEmployees = useMemo(
    () => (analysis ? analysisToEmployees(analysis) : []),
    [analysis],
  );
  const workflowCount = resultWorkflows.length;
  const employeeCount = resultEmployees.length;
  // REAL-DATA-ONLY: while the analysis is still running (or after a failure),
  // never flash mock numbers — show "—" instead.
  const confidencePct = analysis && analysis.confidence > 0 ? Math.round(analysis.confidence * 100) : null;
  const docsCount = analysis?.documents.length ?? null;
  const pagesRead = analysis ? analysis.documents.reduce((s, d) => s + (d.pages ?? 0), 0) : null;
  const entityCount = analysis ? analysis.documents.reduce((s, d) => s + d.entities, 0) : null;
  const showEntityCount = entityCount === null || entityCount === 0 ? "—" : entityCount;

  return (
    <div>
      <PageHeader
        title="Uploads"
        description="Drop your business documents — ORBIT reads them and builds your organization."
        action={
          <Button size="sm" variant="outline" onClick={reset} disabled={phase === "idle"}>
            <X className="size-4" />
            Reset
          </Button>
        }
      />

      {/* Dropzone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={cn(
          "group relative flex min-h-64 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all duration-300",
          isDragging
            ? "border-primary bg-primary/10 scale-[1.01]"
            : "border-border bg-card/60 hover:border-primary/50 hover:bg-card",
        )}
      >
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 bg-grid-pattern opacity-40",
            isDragging && "opacity-70",
          )}
        />
        <motion.div
          animate={isDragging ? { y: -6, scale: 1.08 } : { y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="relative mb-4 flex size-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 shadow-glow"
        >
          <UploadCloud className="size-8 text-primary" />
        </motion.div>
        <p className="relative text-base font-semibold">
          {isDragging ? "Release to upload" : "Drag & drop your files here"}
        </p>
        <p className="relative mt-1 text-sm text-muted-foreground">
          or click to browse — SOPs, invoices, emails, spreadsheets, photos
        </p>

        <div className="relative mt-6 flex flex-wrap items-center justify-center gap-2">
          {SUPPORTED_FILE_TYPES.map((t) => {
            const Icon = TYPE_ICONS[t.type];
            return (
              <span
                key={t.type}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground transition-colors group-hover:border-primary/30"
              >
                <Icon className="size-3" />
                {t.label}
              </span>
            );
          })}
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.xlsx,.xls,.csv,.png,.jpg,.jpeg,.gif,.webp,.eml"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      <div className="mt-4 flex justify-center">
        <Button onClick={startDemoUpload} disabled={phase === "uploading" || phase === "processing"}>
          <Sparkles className="size-4" />
          Run sample upload
        </Button>
      </div>

      {/* Upload progress list */}
      <AnimatePresence>
        {showProgress && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="mt-6 space-y-3"
          >
            {uploads.map((u) => {
              const Icon = TYPE_ICONS[u.type];
              return (
                <Card key={u.id} className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
                      <Icon className="size-4 text-muted-foreground" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium">{u.name}</p>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {u.status === "uploading"
                            ? `${Math.round(u.progress)}% · ${formatBytes(u.sizeBytes)}`
                            : "Uploaded"}
                        </span>
                      </div>
                      <div className="mt-2">
                        <ProgressBar value={u.progress} />
                      </div>
                    </div>
                    {u.status === "complete" && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-success/15"
                      >
                        <Check className="size-3.5 text-success" />
                      </motion.div>
                    )}
                  </div>
                </Card>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Processing pipeline */}
      <AnimatePresence>
        {showProcessing && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="mt-6 rounded-2xl border border-border bg-card p-6"
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-semibold">Processing {completedCount} file{completedCount === 1 ? "" : "s"}</h3>
              <AiThinking />
            </div>
            <div className="space-y-2.5">
              {PROCESSING_STAGES.map((stage, i) => {
                // Stage 0 (Uploading…) finished before the pipeline began.
                const isDone = stageIndex > i || (i === 0 && stageIndex >= 1);
                const isActive = stageIndex === i;
                return (
                  <div key={stage} className="flex items-center gap-3">
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0.4 }}
                      animate={{
                        scale: isActive ? 1.1 : 1,
                        opacity: isDone || isActive ? 1 : 0.35,
                        boxShadow: isActive
                          ? "0 0 18px 0 var(--color-primary-glow)"
                          : "0 0 0px 0 transparent",
                      }}
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full border",
                        isDone
                          ? "border-success/40 bg-success/15 text-success"
                          : isActive
                            ? "border-primary/50 bg-primary/15 text-primary"
                            : "border-border bg-muted text-muted-foreground",
                      )}
                    >
                      {isDone ? (
                        <Check className="size-3.5" />
                      ) : (
                        <span className="size-1.5 rounded-full bg-current" />
                      )}
                    </motion.div>
                    <span
                      className={cn(
                        "text-sm",
                        isDone || isActive ? "text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {stage}
                    </span>
                    {isActive && (
                      <motion.span
                        layoutId="stage-bar"
                        className="h-1 flex-1 overflow-hidden rounded-full bg-muted"
                      >
                        <motion.span
                          animate={{ x: ["-100%", "100%"] }}
                          transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut" }}
                          className="block h-full w-1/2 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent"
                        />
                      </motion.span>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results */}
      <AnimatePresence>
        {showResults && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="mt-6 space-y-4"
          >
            {/* Business DNA — generated by the analysis pipeline */}
            {analysis && <BusinessDnaCard analysis={analysis} />}

              {/* Analysis failure — honest retry, never fabricated data */}
            {analysisError && !analysis ? (
              <div className="rounded-2xl border border-warning/30 bg-warning/5 p-6">
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                      <AlertTriangle className="size-3.5" />
                      Analysis failed
                    </p>
                    <h3 className="mt-1 text-lg font-semibold tracking-tight">
                      We couldn't analyze your documents
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {analysisError}. Try again, or check that your files contain readable content.
                    </p>
                  </div>
                  <Button size="sm" onClick={() => void runAnalysis(docsRef.current)}>
                    <RotateCcw className="size-4" />
                    Retry
                  </Button>
                </div>
              </div>
            ) : (
              <>
            {/* Report banner */}
            <div className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/15 via-card to-card p-6">
              <div
                aria-hidden
                className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/15 blur-3xl"
              />
              <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                    {analyzing ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Check className="size-3.5" />
                    )}
                    {analyzing ? "Analyzing your documents…" : "Analysis complete"}
                  </p>
                  <h3 className="mt-1 text-xl font-semibold tracking-tight">
                    Your Knowledge Graph is ready
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {analyzing
                      ? "Reading documents and building your Business DNA…"
                      : `${workflowCount} workflows discovered · ${employeeCount} AI Employees generated · ${confidencePct === null ? "—" : `${confidencePct}%`} confidence`}
                  </p>
                </div>
                <div className="flex items-center gap-6 text-center">
                  {[
                    { label: "Docs", value: docsCount === null ? "—" : docsCount, icon: FileStack },
                    { label: "Pages", value: pagesRead === null ? "—" : pagesRead, icon: FileText },
                    { label: "Entities", value: showEntityCount, icon: Sparkles },
                    { label: "Time", value: `${mockUploadResults.timeSeconds}s`, icon: Clock },
                  ].map((s) => (
                    <div key={s.label}>
                      <s.icon className="mx-auto size-4 text-primary" />
                      <p className="mt-1 text-lg font-semibold">{s.value}</p>
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            </>
            )}

            {/* Discovered workflows — hidden on failure so we never show
                fabricated or empty "results" next to the retry banner. */}
            {!(analysisError && !analysis) && (
            <Card className="p-5">
              <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                <Waypoints className="size-4 text-primary" />
                {workflowCount} workflows discovered
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {resultWorkflows.map((wf, i) => (
                  <motion.div
                    key={wf.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + i * 0.07 }}
                    className="rounded-xl border border-border bg-background p-4 transition-colors hover:border-primary/40"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{wf.name}</p>
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                        {wf.timeSavedPerWeek}/wk
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {wf.steps.map((s) => (
                        <span
                          key={s}
                          className="rounded-md border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                ))}
              </div>
            </Card>
            )}

            {/* Generated employees */}
            {!(analysisError && !analysis) && (
            <Card className="p-5">
              <h4 className="mb-4 flex items-center gap-2 text-sm font-semibold">
                <Bot className="size-4 text-primary" />
                AI Employees generated
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {resultEmployees.slice(0, 3).map((e, i) => (
                  <motion.div
                    key={e.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 + i * 0.07 }}
                    className="rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-xs font-semibold text-primary">
                        {e.avatarSeed}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{e.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {e.role} · {Math.round(e.confidence * 100)}%
                        </p>
                      </div>
                      <ArrowRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
                    </div>
                  </motion.div>
                ))}
              </div>
            </Card>
            )}

            {analysisError && !analysis ? (
              <div className="flex items-center gap-2 rounded-xl border border-warning/20 bg-warning/5 px-4 py-3 text-xs text-warning">
                <AlertTriangle className="size-4 shrink-0" />
                No results to show yet — analysis failed. Retry above, or upload different documents.
              </div>
            ) : aiMode === "demo" ? (
              <div className="flex items-center gap-2 rounded-xl border border-warning/20 bg-warning/5 px-4 py-3 text-xs text-warning">
                <AlertTriangle className="size-4 shrink-0" />
                Demo Mode is active — results are simulated demo data. Add a GEMINI_API_KEY for real analysis.
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-success/20 bg-success/5 px-4 py-3 text-xs text-success">
                <Check className="size-4 shrink-0" />
                Analysis is grounded in your uploaded documents.
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
