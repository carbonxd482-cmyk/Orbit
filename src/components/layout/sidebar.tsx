"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Orbit } from "lucide-react";
import { cn } from "@/lib/utils";
import { dashboardNavItems } from "@/config/site";
import { WorkspaceSelector } from "./workspace-selector";

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-card/40 md:flex print:hidden">
      <div className="flex h-16 shrink-0 items-center gap-2 px-4">
        <div className="flex size-7 items-center justify-center rounded-md bg-primary/15">
          <Orbit className="size-4 text-primary" />
        </div>
        <span className="text-sm font-semibold tracking-tight">ORBIT</span>
      </div>

      <div className="px-3 pb-3">
        <WorkspaceSelector />
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        {dashboardNavItems.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <p className="px-2 text-xs text-muted-foreground">
          Sprint 1 foundation build
        </p>
      </div>
    </aside>
  );
}
