"use client";

import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

const STEPS = [
  {
    step: "01",
    title: "Upload what you already have",
    description:
      "SOPs, spreadsheets, invoices, customer emails, meeting notes, even a photo of a whiteboard process. No formatting or cleanup needed.",
  },
  {
    step: "02",
    title: "ORBIT reads and understands",
    description:
      "Gemini analyzes the full corpus and reconstructs your departments, roles, responsibilities, and recurring workflows — each fact traceable back to its source.",
  },
  {
    step: "03",
    title: "Review the Knowledge Graph",
    description:
      "Explore what ORBIT found, correct anything it got wrong, and confirm the workflows worth automating. Nothing is hidden or assumed.",
  },
  {
    step: "04",
    title: "Generate and simulate AI Employees",
    description:
      "Approve a scoped AI Employee for a confirmed workflow, then run it against realistic scenarios in a sandbox before it goes live.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-border bg-card/30">
      <div className="container py-20 sm:py-28">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <Badge variant="default" className="mb-4">
            How it works
          </Badge>
          <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            From scattered documents to working AI Employees
          </h2>
        </div>

        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-8 sm:grid-cols-2">
          {STEPS.map((item, i) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="relative pl-14"
            >
              <span className="absolute left-0 top-0 flex size-9 items-center justify-center rounded-lg border border-border bg-background font-mono text-xs text-muted-foreground">
                {item.step}
              </span>
              <h3 className="text-base font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {item.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
