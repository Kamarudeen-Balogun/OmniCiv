# Orchestrator prompts

LLM system prompts that define how the orchestrator behaves. These are the
operating contract for the agent — treat changes here with the same care as code.

- `orchestrator_system.md` — the primary system prompt (consolidates and expands
  the repo-root seed specs). Enforces the prime directive: **orchestrate and
  narrate, never compute.**

Keep prompts in sync with `docs/GUARDRAILS.md`. When a rule changes, change it in
GUARDRAILS.md first, then reflect it here.
