# ORBIT — Architecture Notes

Companion to `README.md`. This file explains *why* the codebase is
structured the way it is, so future contributors don't have to
reverse-engineer intent from file layout alone.

## Folder structure rationale

```
src/
├── app/            Routes ONLY. A page.tsx should compose components and
│                    fetch data — it should never contain a component
│                    definition of its own beyond that composition.
├── components/
│   ├── ui/          Primitives (shadcn/ui + Radix). No business logic,
│   │                 no domain awareness. These are the only components
│   │                 allowed to reference design tokens directly.
│   ├── landing/      Marketing-page-only components. Never imported
│   │                 outside app/(marketing).
│   ├── layout/       App shell components (sidebar, top nav, workspace
│   │                 selector) shared across every authenticated page.
│   ├── auth/         Login/signup form components.
│   ├── {feature}/    One folder per product area (uploads, business-map,
│   │                 ai-employees, simulation, settings) — components
│   │                 here are domain-aware but page-agnostic within
│   │                 that feature.
│   └── shared/       Cross-feature patterns used by more than one
│                     feature folder (e.g. a generic EmptyState,
│                     PageHeader, StatusBadge).
├── hooks/           Reusable client-side hooks, framework-agnostic where
│                     possible.
├── lib/
│   ├── supabase/     The ONLY place Supabase clients are constructed.
│   │                 Nothing outside this folder should call
│   │                 createBrowserClient/createServerClient directly.
│   └── validations/  Zod schemas, one file per form/domain object.
├── types/           Hand-authored types today; `database.ts` specifically
│                     is designed to be replaced wholesale by
│                     `supabase gen types` once real migrations exist,
│                     without touching any other file in the codebase.
├── providers/       React context providers that wrap server-fetched
│                     initial state (auth session, active workspace) for
│                     client-side reactivity — see each file's top comment
│                     for why it's separated from `providers.tsx`.
└── config/          Static configuration (nav items, site metadata) —
                      no environment-dependent or user-dependent data here.
```

## Design tokens

Every color in this codebase resolves to a CSS variable defined once in
`app/globals.css` (`--color-*`) and exposed to Tailwind via
`tailwind.config.ts`. **No component should ever write a raw hex value.**
This is what lets a single change — e.g., adjusting `--color-primary` —
propagate through every button, badge, and focus ring in the product
instantly, and is the mechanical foundation for the "everything feels like
one system" quality this product is explicitly designed around (see the
ORBIT PRD, Section 34).

The same discipline applies to spacing (Tailwind's default scale plus the
few custom values in `tailwind.config.ts`'s `spacing` block) and radius
(`--radius`, with `sm`/`md`/`lg`/`xl`/`2xl` all derived from it) — a
component should reach for a token, never write an arbitrary pixel value.

## Why a modular monolith folder structure even in the frontend

Even though this repository doesn't yet have a separate backend service
(no API routes with real logic exist yet — see `PROGRESS.md`), the
`components/{feature}/` split mirrors the backend module boundaries
documented in the ORBIT PRD (Section 14: Identity, Workspaces, Ingestion,
Analysis, Graph, Workflows, AI Employees, Simulation). Keeping the
frontend's feature folders aligned with those same boundaries now means
that when real API routes are added, the natural place to add
data-fetching logic on the frontend is obvious and already exists.

## Auth flow, in one paragraph

`middleware.ts` (via `lib/supabase/middleware.ts`) refreshes the Supabase
session cookie on every request and redirects unauthenticated users away
from any route not in the `PUBLIC_ROUTES` allowlist. `app/layout.tsx`
additionally resolves the session server-side once per request and hands
it to `AuthProvider` as an initial value, so the client never renders a
loading flash before knowing whether a user is signed in — it only needs
to *stay in sync* thereafter via `onAuthStateChange`.
