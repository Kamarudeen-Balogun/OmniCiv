# infra/scripts

Developer and ops scripts. Planned:

- `dev-setup.*` — install deps for web + compute, copy `.env.example` → `.env`.
- `ingest-standards.*` — run the KB ingestion pipeline (chunk → embed → tag).
- `seed-db.*` — apply `supabase/seed`.
- `check-provenance.*` — CI check: every report number references a result with
  provenance + a Worked Calculation (enforces docs/GUARDRAILS.md).

Keep scripts cross-platform where possible (the team develops on Windows and
Unix). Prefer Python or Node over shell-specific syntax.
