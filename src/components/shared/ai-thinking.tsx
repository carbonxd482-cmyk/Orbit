"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { THINKING_PHRASES } from "@/lib/mock-data";

interface AiThinkingProps {
  /** Interval between phrase switches, in ms. */
  interval?: number;
  /** Start index into THINKING_PHRASES. */
  startIndex?: number;
  className?: string;
}

/**
 * Animated "fake AI thinking" text — cycles through ORBIT's signature
 * phrases (Understanding your business…, Reading SOP…, etc.) with a
 * glowing sparkle. Reused by Uploads, Simulation, and any "running" state
 * so the whole product feels alive.
 */
export function AiThinking({
  interval = 1100,
  startIndex = 0,
  className,
}: AiThinkingProps) {
  const [index, setIndex] = useState(startIndex);

  useEffect(() => {
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % THINKING_PHRASES.length);
    }, interval);
    return () => clearInterval(t);
  }, [interval]);

  return (
    <div className={`flex items-center gap-2 ${className ?? ""}`}>
      <motion.span
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
        className="relative flex size-4 items-center justify-center"
      >
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/40" />
        <Sparkles className="relative size-4 text-primary" />
      </motion.span>
      <AnimatePresence mode="wait">
        <motion.span
          key={index}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="text-sm text-muted-foreground"
        >
          {THINKING_PHRASES[index]}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}
