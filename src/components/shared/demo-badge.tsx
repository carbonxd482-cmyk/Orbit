"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Floating "Demo Mode" pill pinned to the top-right of the dashboard shell.
 * Signals to judges that the app is a self-contained demo experience.
 * Hidden when printing (Executive Report PDF).
 */
export function DemoBadge() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "pointer-events-none fixed right-4 top-4 z-[60] hidden items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 backdrop-blur-md sm:flex",
        "print:hidden",
      )}
    >
      <Sparkles className="size-3 text-primary" />
      <span className="text-xs font-medium text-primary">Demo Mode</span>
      <span className="relative flex size-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
        <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
      </span>
    </motion.div>
  );
}
