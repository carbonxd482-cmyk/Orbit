"use client";

import { motion } from "framer-motion";
import {
  FileText,
  Sheet,
  Mail,
  Image as ImageIcon,
  Orbit,
} from "lucide-react";
import { cn } from "@/lib/utils";

const SOURCE_ITEMS = [
  { icon: FileText, label: "SOP.pdf" },
  { icon: Sheet, label: "Invoices.xlsx" },
  { icon: Mail, label: "Client emails" },
  { icon: ImageIcon, label: "Process photo" },
];

const EMPLOYEE_ITEMS = [
  { label: "Invoice Reconciler", accent: false },
  { label: "Client Onboarder", accent: true },
  { label: "Support Triage", accent: false },
];

const containerVariants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.3 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -12 },
  show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

const itemVariantsRight = {
  hidden: { opacity: 0, x: 12 },
  show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
};

/**
 * The product's signature visual: raw business documents flowing into a
 * central understanding layer, resolving into named AI Employees. This is
 * the "architecture illustration" placeholder called for in the brief —
 * intentionally built as a real, if simplified, illustration rather than
 * a gray box, since this diagram *is* the product's core pitch.
 */
export function PipelineVisual() {
  return (
    <div className="relative mx-auto grid w-full max-w-4xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-10 sm:gap-8">
      {/* Source documents column */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="flex flex-col gap-3"
      >
        {SOURCE_ITEMS.map((item) => (
          <motion.div
            key={item.label}
            variants={itemVariants}
            className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2.5 shadow-card"
          >
            <item.icon className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-xs text-muted-foreground">
              {item.label}
            </span>
          </motion.div>
        ))}
      </motion.div>

      {/* Center: connecting lines + orbit node */}
      <div className="relative flex h-full items-center justify-center px-2 sm:px-6">
        <svg
          className="absolute inset-0 size-full"
          viewBox="0 0 200 240"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {[40, 100, 160, 200].map((y, i) => (
            <motion.path
              key={`in-${i}`}
              d={`M 0 ${y > 200 ? 200 : y} C 60 ${y > 200 ? 200 : y}, 60 120, 100 120`}
              stroke="var(--color-border)"
              strokeWidth="1.5"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1, delay: 0.4 + i * 0.1, ease: "easeInOut" }}
            />
          ))}
          {[50, 120, 190].map((y, i) => (
            <motion.path
              key={`out-${i}`}
              d={`M 100 120 C 140 120, 140 ${y}, 200 ${y}`}
              stroke="var(--color-primary)"
              strokeOpacity={0.35}
              strokeWidth="1.5"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1, delay: 0.9 + i * 0.1, ease: "easeInOut" }}
            />
          ))}
        </svg>

        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex size-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 shadow-glow sm:size-20"
        >
          <motion.div
            className="absolute inset-0 rounded-2xl border border-primary/40"
            animate={{ scale: [1, 1.25, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
          />
          <Orbit className="size-7 text-primary sm:size-9" />
        </motion.div>
      </div>

      {/* AI Employees column */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        transition={{ delayChildren: 0.9 }}
        className="flex flex-col gap-3"
      >
        {EMPLOYEE_ITEMS.map((item) => (
          <motion.div
            key={item.label}
            variants={itemVariantsRight}
            className={cn(
              "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 shadow-card",
              item.accent
                ? "border-primary/30 bg-primary/[0.07]"
                : "border-border bg-card",
            )}
          >
            <span
              className={cn(
                "size-2 shrink-0 rounded-full",
                item.accent ? "bg-primary" : "bg-success",
              )}
            />
            <span className="truncate text-xs font-medium text-foreground">
              {item.label}
            </span>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
