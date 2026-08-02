"use client";

import {
  createContext,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Database } from "@/types/database";

export type Workspace = Database["public"]["Tables"]["workspaces"]["Row"];

export interface WorkspaceContextValue {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  setActiveWorkspaceId: (id: string) => void;
}

export const WorkspaceContext = createContext<WorkspaceContextValue>({
  workspaces: [],
  activeWorkspace: null,
  setActiveWorkspaceId: () => {},
});

interface WorkspaceProviderProps {
  children: ReactNode;
  /** Resolved server-side (per-user workspace membership query). */
  initialWorkspaces: Workspace[];
  initialActiveWorkspaceId?: string;
}

export function WorkspaceProvider({
  children,
  initialWorkspaces,
  initialActiveWorkspaceId,
}: WorkspaceProviderProps) {
  const [activeId, setActiveId] = useState<string | null>(
    initialActiveWorkspaceId ?? initialWorkspaces[0]?.id ?? null,
  );

  const activeWorkspace = useMemo(
    () => initialWorkspaces.find((w) => w.id === activeId) ?? null,
    [initialWorkspaces, activeId],
  );

  const setActiveWorkspaceId = useCallback((id: string) => {
    setActiveId(id);
    // TODO(sprint-2): persist the active workspace choice (cookie or
    // profile-level preference) so it survives a full page reload.
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces: initialWorkspaces,
        activeWorkspace,
        setActiveWorkspaceId,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
