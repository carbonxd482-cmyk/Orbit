import { Sidebar } from "./sidebar";
import { TopNav } from "./top-nav";
import { DemoBadge } from "@/components/shared/demo-badge";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  // print: overrides make the Executive Report PDF print only the content.
  return (
    <div className="flex h-screen overflow-hidden bg-background print:block print:h-auto print:overflow-visible">
      <DemoBadge />
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden print:block print:h-auto print:overflow-visible">
        <TopNav />
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8 print:overflow-visible print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
