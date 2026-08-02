"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export function SuggestedActions({
  actions,
}: {
  actions: { title: string; description: string }[];
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-4 text-primary" />
          Suggested next steps
        </CardTitle>
        <CardDescription>Based on your workspace's current state.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 pt-0">
        {actions.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            Everything is accounted for — great work.
          </p>
        ) : (
          actions.map((action) => (
            <button
              key={action.title}
              className="group flex w-full items-center gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-accent"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{action.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {action.description}
                </p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </button>
          ))
        )}
      </CardContent>
    </Card>
  );
}
