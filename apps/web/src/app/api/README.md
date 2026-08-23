# app/api — gateway / BFF route handlers

The web client's only backend surface. Responsibilities: auth (Supabase JWT),
role-based access, rate limiting, request validation, and fan-out to the
orchestrator, RAG, and compute services. See `docs/API_SPEC.md`.

**This layer contains no engineering math.** It forwards compute requests to
`services/compute` and returns results (with provenance + Worked Calculation
steps) to the client.

Planned route groups: `projects/`, `analyses/`, `knowledge/`, `reports/`,
`learn/`, `webhooks/`.
