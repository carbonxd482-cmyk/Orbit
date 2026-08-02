"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Search, Sparkles, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dashboardNavItems } from "@/config/site";
import { MobileSidebar } from "./mobile-sidebar";
import { AskOrbitDialog } from "@/components/shared/ask-orbit-dialog";

export function TopNav() {
  const pathname = usePathname();
  const [chatOpen, setChatOpen] = useState(false);
  const activeItem = dashboardNavItems.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const title = activeItem?.label ?? "ORBIT";

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4 sm:px-6 print:hidden">
      <div className="flex items-center gap-3">
        <MobileSidebar />
        <h1 className="text-base font-semibold tracking-tight">{title}</h1>
      </div>

      <div className="flex items-center gap-2 pr-20 sm:pr-28">
        <Button
          variant="outline"
          size="sm"
          className="hidden text-muted-foreground sm:inline-flex"
        >
          <Search className="size-3.5" />
          Search
          <kbd className="ml-2 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            ⌘K
          </kbd>
        </Button>
        <Button variant="ghost" size="icon" className="sm:hidden">
          <Search className="size-4" />
          <span className="sr-only">Search</span>
        </Button>

        <Button size="sm" onClick={() => setChatOpen(true)} className="hidden sm:inline-flex">
          <Sparkles className="size-3.5" />
          Ask Orbit
        </Button>
        <Button variant="ghost" size="icon" className="sm:hidden" onClick={() => setChatOpen(true)}>
          <Sparkles className="size-4" />
          <span className="sr-only">Ask Orbit</span>
        </Button>

        <Button variant="ghost" size="icon" className="relative" asChild>
          <Link href="/report" aria-label="Executive report">
            <FileText className="size-4" />
          </Link>
        </Button>

        <Button variant="ghost" size="icon" className="relative">
          <Bell className="size-4" />
          <span className="absolute right-2 top-2 size-1.5 rounded-full bg-primary" />
          <span className="sr-only">Notifications</span>
        </Button>
      </div>

      <AskOrbitDialog open={chatOpen} onOpenChange={setChatOpen} />
    </header>
  );
}
