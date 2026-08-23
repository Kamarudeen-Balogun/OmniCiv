# Contributing to OmniCiv

Thanks for helping build a *verifiable* engineering platform. The rules below exist to protect the one thing that makes OmniCiv trustworthy: **the math is always correct, cited, and cross-checkable.**

## Golden rules (read [docs/GUARDRAILS.md](GUARDRAILS.md) first)

1. **Never let the LLM compute numbers.** All engineering values come from `services/compute`. If you find LLM-produced numbers anywhere in a result, report, or lesson, that's a bug.
2. **Every result needs a citation, a provenance record, and a Worked Calculation trace.** No exceptions.
3. **Units are explicit end to end** (`{value, unit}` + `pint`).
4. **Reproducible:** same inputs + same version ⇒ same output. Version your modules.

## Repo structure

- `apps/web` — Next.js frontend (TypeScript, Tailwind). See its README.
- `services/compute` — Python deterministic engine. See `docs/COMPUTE_MODULES.md`.
- `services/orchestrator` — LLM + RAG glue and prompts.
- `packages/shared-types` — shared contracts (Pydantic → JSON Schema → TS).
- `supabase/` — schema & migrations. `knowledge/` — standards & formula registry.

## Adding a compute module (Module SDK)

Four artifacts, no core changes (see `docs/COMPUTE_MODULES.md` §4):
1. Pydantic input schema  2. Compute function (must emit `steps[]`)  3. Formula pack (YAML + citations)  4. Report template. Then register it in `core/registry.py`.

**Every module must ship golden tests** against a textbook/standard worked example.

## Frontend conventions

- Mobile-first; every screen must work on a phone (see `docs/UI_DESIGN.md`).
- Use design tokens (`src/styles/globals.css`) — no hard-coded colors.
- Accessibility (WCAG 2.2 AA) is an acceptance criterion, not a follow-up.

## Commits & PRs

- Conventional commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`).
- PRs describe *what* and *why*; link the relevant doc/section.
- CI must pass: lint, typecheck, unit tests, and module golden tests.

## Tone (applies to product copy too)

Plain, precise, non-absolute. No grandiose claims — mirror the report guardrails.
