"use client";

import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "./theme-provider";

/**
 * Global providers. The app is a frictionless demo with no auth — the
 * workspace is seeded server-side from demo data directly in
 * app/(dashboard)/layout.tsx, so no auth/session provider is needed here.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      {children}
      <Toaster />
    </ThemeProvider>
  );
}
