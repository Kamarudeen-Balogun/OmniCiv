# orchestrator/src

Implementation of the orchestration agent.

- `agent/` — the planning + tool-calling loop (classify → retrieve → compute →
  verify → draft). Calls the compute engine over HTTP; never does math itself.
- `rag/` — retrieval over pgvector, filtered by standard family × domain
  (docs/KNOWLEDGE_BASE.md §5). Returns clause + citation + linked formula/module.
- `prompts/` — loads and templates the system prompts from `../prompts/`.

Language: Python (FastAPI) or TypeScript — TBD in Phase 1. The service exposes
`POST /orchestrate` (docs/API_SPEC.md §3).
