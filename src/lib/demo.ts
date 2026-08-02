/**
 * Demo data — the app runs entirely without authentication or a backend.
 * Every authenticated surface (dashboard shell, workspace selector) renders
 * against these hardcoded objects, so the experience is fully demoable for
 * judges with zero accounts, sessions, or Supabase calls.
 *
 * The `demoWorkspace` shape matches the `workspaces` Row type in
 * `types/database.ts`, which `WorkspaceProvider` still consumes, so no
 * consumer needed reshaping — only the data source changed from DB to mock.
 */

export const demoUser = {
  id: "demo-user",
  full_name: "Demo User",
  email: "demo@orbit.ai",
};

export const demoWorkspace = {
  id: "demo-workspace",
  name: "Demo Company",
  industry_hint: "Field services",
  owner_id: demoUser.id,
  plan_tier: "free",
  settings: {},
  created_at: "2026-07-20T09:00:00Z",
  updated_at: "2026-07-28T09:00:00Z",
};

export const demoWorkspaces = [demoWorkspace];
