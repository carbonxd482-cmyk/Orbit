# ORBIT — Build Progress

## Sprint 0 — Foundation (this delivery)

**Status: complete**

- [x] Project config (Next.js 15 App Router, TypeScript strict, Tailwind, shadcn/ui config, ESLint/Prettier scaffolding)
- [x] Full folder structure (`app`, `components`, `hooks`, `lib`, `types`, `providers`, `config`)
- [x] Design tokens: full dark-mode-first color system (exact palette from brief) + light theme override, typography scale, spacing scale, radius scale, motion tokens
- [x] Core UI primitives: Button, Card, Badge, Separator, Avatar, Input, Label, Tooltip, Skeleton, Toaster (sonner)
- [x] Supabase integration layer: browser client, server client, middleware session-refresh helper
- [x] Root middleware wiring protected-route redirects
- [x] Theme provider (next-themes, dark-mode-first), Auth provider, Workspace provider (contexts wired, not yet backed by real queries)
- [x] Root layout (fonts, metadata, provider composition, server-side session resolution)
- [x] Hand-authored types mirroring the PRD's DB schema (`types/database.ts`, `types/domain.ts`) — placeholders for what `supabase gen types` will produce once migrations exist
- [x] Landing Page — fully built: Navbar (scroll-aware glass effect), Hero with signature animated pipeline visual, Feature Cards, How It Works, CTA band, Footer

## Sprint 1 — Auth + Dashboard Shell

**Status: complete, and build-validated** (see "Validation" below — this
wasn't just written, it was actually compiled and typechecked).

- [x] Zod schemas for login/signup/create-workspace
- [x] Form primitive family wrapping react-hook-form (`components/ui/form.tsx`)
- [x] DropdownMenu, Dialog, Sheet primitives (Radix-based)
- [x] Server Actions: `signInWithPassword`, `signUpWithPassword`, `signOut`, `createWorkspace` (email/password only — Google OAuth was implemented, then deliberately removed; see "Post-Sprint-1 change" below)
- [x] Email-confirmation callback route handler (`/auth/callback`) exchanging the code for a session
- [x] `/login`, `/signup` pages — AuthCard, LoginForm, SignupForm, `(auth)` layout
- [x] Dashboard shell: Sidebar, WorkspaceSelector, CreateWorkspaceDialog, UserMenu, MobileSidebar (Sheet-based responsive nav), TopNav (route-aware title, search trigger, notifications), DashboardShell
- [x] `(dashboard)/layout.tsx` — resolves real workspace membership server-side via `getWorkspacesForCurrentUser()`, gates brand-new accounts into a "create your first workspace" screen instead of rendering an empty shell
- [x] Dashboard page — MetricCard, RecentUploads, RecentActivity, SuggestedActions, all against clearly-labeled placeholder data (no fake charts, per brief)

### Validation performed on this sprint (not just written — actually run)

- `npm install` — clean install, 440 packages
- `npx tsc --noEmit` — **found two real bugs**, both fixed before delivery:
  1. Implicit `any` on cookie-array callback parameters in `lib/supabase/server.ts` / `middleware.ts` — fixed with explicit typing.
  2. A dependency version mismatch: `@supabase/ssr@0.5.2` (originally pinned) imports a subpath (`@supabase/supabase-js/dist/module/lib/types`) that no longer exists in `@supabase/supabase-js@2.111.0`, silently collapsing every table's Insert/Update type to `never`. Fixed by bumping to `@supabase/ssr@^0.12.4`, which restored full type inference end-to-end. **This is exactly the class of bug that "looks like working code" but silently isn't** — worth knowing about if you ever see `never[]` errors on a Supabase `.insert()` call again after a dependency bump.
- `npm run build` — **clean production build.** Every route compiles, typechecks, and correctly renders as dynamic (`ƒ`) — `/`, `/login`, `/signup`, `/dashboard`, `/auth/callback`, `/_not-found` — which is the expected result given cookie/session access in the root layout and middleware.

### Post-Sprint-1 change: Google OAuth removed

Google OAuth (button, `signInWithGoogle` Server Action, and the
`lh3.googleusercontent.com` image remote pattern) was implemented in
Sprint 1 and then **deliberately removed** at the product owner's
request, in favor of email/password-only auth for now. What changed:

- Deleted `components/auth/google-oauth-button.tsx`
- Removed `signInWithGoogle` from `lib/actions/auth.ts`
- Removed the OAuth button + "OR" divider from `LoginForm` and `SignupForm` (each form now goes straight to its fields)
- Removed the Google avatar remote pattern from `next.config.ts`
- The `/auth/callback` route **was kept** — it's still required for the email-confirmation link Supabase sends on signup, which is unrelated to OAuth
- Re-validated with `tsc --noEmit` and `next build` after the removal — both still pass clean

If Google (or another OAuth provider) is added back later, the removed
pieces above are the exact surface area to reintroduce.

## Sprint 2 — Feature Pages (placeholder UI only, per today's scope)

- [ ] Uploads page: drag-and-drop UI, supported-format cards, upload list (client-side state only, no persistence)
- [ ] Business Map page: placeholder graph, node cards, zoom controls, search, empty state
- [ ] AI Employees page: employee cards, status badges, capabilities, create-employee button, empty state

## Sprint 3 — Simulation, Settings, Profile

- [ ] Simulation page: timeline layout, execution steps, logs, approval card
- [ ] Settings: Profile, Workspace, API Keys (placeholder), Theme toggle, Danger Zone
- [ ] Profile page

## Explicitly out of scope for all of the above (future, per today's brief)

- Gemini / AI analysis of any kind
- Real file parsing or storage persistence
- Live data anywhere (all placeholder data is clearly structured mock data, typed against the same shapes the real API will eventually return)
- Billing
