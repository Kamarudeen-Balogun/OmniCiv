# services/orchestrator — LLM orchestration & RAG

The **orchestrator** is the agent that plans workflows, selects methods, retrieves
citations, and writes narrative. It **never computes engineering numbers** — it
calls `services/compute` for all math and echoes those values with their
provenance (docs/ARCHITECTURE.md §3.3, docs/GUARDRAILS.md).

## Responsibilities

1. Classify the request → domain + method (e.g. `geotech.triaxial`).
2. Query RAG for the exact formula + safety factors + **citation** (before compute).
3. Build a validated input payload and call the compute engine.
4. Synthesize the report narrative from the returned JSON + citations, under the
   tone guardrails — inserting only computed values, never invented ones.

## Layout

```
prompts/                # LLM system prompts (the operating contract)
src/
├── agent/              # planning / tool-calling loop
├── rag/                # retrieval over pgvector (standard × domain filtered)
└── prompts/            # prompt loading/templating
```

## Model

Narrative synthesis only, via OpenRouter (`OPENROUTER_MODEL`). The model's output
is prose + structure; every number in it must trace to a compute result.

> The original seed specs (`agent_architecture_rules.md`,
> `omniciv-agent-instructions.md` at the repo root) are consolidated and expanded
> into `prompts/orchestrator_system.md`.
