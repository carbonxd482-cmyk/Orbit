"use client";

import { Activity } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { formatRelativeTime } from "@/lib/format";

export function RecentActivity({
  events,
}: {
  events: { description: string; timestamp: string }[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Recent activity</CardTitle>
        <CardDescription>What's happened in this workspace.</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {events.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            No activity yet — upload documents to get started.
          </p>
        ) : (
          <ol className="space-y-4">
            {events.map((event, i) => (
              <li key={event.description + i} className="relative flex gap-3 pl-1">
                <div className="flex flex-col items-center">
                  <div className="z-10 flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background">
                    <Activity className="size-3 text-muted-foreground" />
                  </div>
                  {i < events.length - 1 && <div className="w-px flex-1 bg-border" />}
                </div>
                <div className="pb-4">
                  <p className="text-sm">{event.description}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatRelativeTime(event.timestamp)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
