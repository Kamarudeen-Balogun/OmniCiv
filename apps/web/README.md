# @omniciv/web

The OmniCiv frontend — Next.js (App Router) + TypeScript + Tailwind, serving both **Practice** and **Learn** modes. Mobile-first PWA. Talks only to the API gateway (`/api/*`); never computes engineering numbers itself (except offline Pyodide core calcs behind a flag).

## Getting started

```bash
pnpm install           # from repo root
cp .env.local.example .env.local
pnpm --filter @omniciv/web dev   # or: pnpm dev
```

Open http://localhost:3000.

## Structure

```
src/
├── app/                 # App Router routes
│   ├── layout.tsx       # root layout (theme, fonts, providers)
│   ├── page.tsx         # landing / redirect to dashboard
│   ├── (marketing)/     # public marketing pages
│   ├── (app)/           # authenticated app (dashboard, projects, analyses, reports, knowledge, learn, settings)
│   └── api/             # gateway/BFF route handlers
├── components/
│   ├── ui/              # design-system primitives (shadcn/ui-based)
│   ├── layout/          # AppShell, sidebar, bottom nav (responsive)
│   ├── compute/         # ResultCard, ProvenancePanel, WorkedCalculation
│   ├── charts/          # PlotViewer & chart wrappers
│   └── knowledge/       # StandardBrowser, CitationChip
├── lib/                 # api client, supabase client, utils
├── hooks/               # React hooks
├── stores/              # Zustand stores
├── styles/globals.css   # design tokens (source of truth)
└── types/               # local types (shared contracts come from @omniciv/shared-types)
```

## Conventions

- **Mobile-first.** Design/verify the phone layout before desktop (see `../../docs/UI_DESIGN.md`).
- **Tokens only.** Colors/spacing/radius come from `globals.css` + `tailwind.config.ts` — no hard-coded hex.
- **Every number is traceable.** Result components must expose provenance + a viewable Worked Calculation.
- **Accessible by default** (WCAG 2.2 AA), theme-aware (light/dark), respects reduced motion.
