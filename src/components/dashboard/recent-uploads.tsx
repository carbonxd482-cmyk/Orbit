"use client";

import { FileText, Sheet, Mail, Image as ImageIcon, File } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";

function iconFor(type: string) {
  const key = type.split("/").pop() ?? type;
  if (/sheet|xlsx|xls|csv/.test(key)) return Sheet;
  if (/mail|eml|message/.test(key)) return Mail;
  if (/png|jpg|jpeg|gif|webp|image/.test(key)) return ImageIcon;
  if (/doc|text|txt/.test(key)) return File;
  return FileText;
}

export function RecentUploads({
  documents,
}: {
  documents: { name: string; type: string; pages: number }[];
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base">Recent uploads</CardTitle>
        <CardDescription>The documents your analysis is grounded in.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 pt-0">
        {documents.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            No documents uploaded yet.
          </p>
        ) : (
          documents.map((upload) => {
            const Icon = iconFor(upload.type);
            return (
              <div
                key={upload.name}
                className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-accent"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-background">
                  <Icon className="size-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{upload.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {upload.pages > 0 ? `${upload.pages} page(s)` : "extracted"} · analyzed
                  </p>
                </div>
                <StatusBadge status="analyzed" />
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
