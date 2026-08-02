"use client";

import { motion } from "framer-motion";
import { Waypoints, Bot, FlaskConical, ShieldCheck } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FEATURES = [
  {
    icon: Waypoints,
    title: "Automatic Knowledge Graph",
    description:
      "ORBIT reconstructs your departments, roles, and workflows from documents you already have — no manual mapping required.",
  },
  {
    icon: Bot,
    title: "AI Employees, not chatbots",
    description:
      "Every AI Employee is scoped to one real workflow, with explicit instructions and data access you review before it exists.",
  },
  {
    icon: FlaskConical,
    title: "Simulate before you deploy",
    description:
      "Run every AI Employee against realistic scenarios in an isolated sandbox before it ever touches a real customer or record.",
  },
  {
    icon: ShieldCheck,
    title: "Reviewed, never automatic",
    description:
      "Nothing goes live without a human approving it first — the Knowledge Graph and every generated employee stay fully editable.",
  },
];

export function FeatureCards() {
  return (
    <section id="product" className="container py-20 sm:py-28">
      <div className="mx-auto mb-14 max-w-2xl text-center">
        <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          The understanding layer your business never had
        </h2>
        <p className="mt-4 text-muted-foreground">
          Not another automation canvas to configure. ORBIT starts from what
          you already have.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature, i) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
          >
            <Card className="h-full transition-colors hover:border-primary/30">
              <CardHeader>
                <div className="mb-2 flex size-9 items-center justify-center rounded-lg bg-primary/10">
                  <feature.icon className="size-4.5 text-primary" />
                </div>
                <CardTitle className="text-base">{feature.title}</CardTitle>
                <CardDescription>{feature.description}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
