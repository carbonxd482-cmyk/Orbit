# ORBIT

**Upload your business. Get AI Employees in minutes.**

ORBIT is an AI Business Operating Intelligence platform. This repository is
the production-grade application foundation — the shell, design system,
data layer contracts, and page scaffolding that every future feature
(document ingestion, Gemini analysis, AI Employee generation, simulation)
will plug into.

> **Sprint status:** Foundation (Sprint 0). See `PROGRESS.md` for what's
> built vs. placeholder.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router, React Server Components) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS + shadcn/ui (Radix primitives) |
| Motion | Framer Motion |
| Forms | React Hook Form + Zod |
| Auth / DB | Supabase (Auth, Postgres, Row Level Security) |
| Icons | Lucide |

## Getting started

```bash
pnpm install
# Fill in your Supabase project keys in .env.local (already present in this repo)
pnpm dev
```

The app runs at `http://localhost:3000`.

## Project structure

See `ARCHITECTURE.md` for the full folder-by-folder rationale. In short:

```
src/
├── app/            # routes only — no business logic lives here
├── components/     # ui/ (primitives) + feature folders + shared/
├── hooks/          # reusable client-side hooks
├── lib/            # supabase clients, utils, zod schemas
├── types/          # domain types, hand-authored to mirror the DB schema
├── providers/      # app-wide React context providers
└── config/         # static app configuration (nav items, site metadata)
```

## Design system

Dark mode is the default and primary experience. All colors, spacing, and
typography are defined as CSS variables in `src/app/globals.css` and
consumed exclusively through Tailwind tokens — no component ever hardcodes
a raw color value. See `ARCHITECTURE.md` → "Design tokens" for the full
palette and rationale.

## What's intentionally NOT built yet

Per the current sprint scope, the following are UI-only / placeholder by
design and will be wired up in later sprints:

- Gemini / AI analysis (no model calls anywhere in this codebase yet)
- File parsing (Upload page accepts files client-side but does not persist or process them)
- Live data on Dashboard, Business Map, AI Employees, Simulation pages (structured, realistic placeholder data only)
- Billing

Nothing in this codebase fakes these as working — every placeholder is
visually and structurally honest about being a placeholder (explicit empty
states, disabled actions where appropriate, `// TODO(sprint-N):` markers
in code comments).
