import { WorkspaceProvider } from "@/providers/workspace-provider";
import { OrbitProvider } from "@/providers/orbit-provider";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { demoWorkspaces } from "@/lib/demo";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Frictionless demo: the shell always opens with a single "Demo Company"
  // workspace. There is no auth, no membership query, and no first-run gate.
  return (
    <WorkspaceProvider initialWorkspaces={demoWorkspaces}>
      <OrbitProvider>
        <DashboardShell>{children}</DashboardShell>
      </OrbitProvider>
    </WorkspaceProvider>
  );
}
