# lib — client utilities

Non-UI helpers used across the app:

- `api.ts` — typed client for the gateway (`/api/*`). The web app talks only to
  the gateway, never directly to compute/orchestrator.
- `supabase.ts` — browser + server Supabase clients (auth, storage, realtime).
- `format.ts` — number/unit formatting (tabular figures, unit display).
- `pyodide.ts` — (flagged) offline core-calc runner for low-bandwidth mode.

Types shared with the backend come from `@omniciv/shared-types`, generated from
the compute engine's Pydantic schemas — don't hand-duplicate them here.
