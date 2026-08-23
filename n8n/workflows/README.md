# n8n/workflows — ingestion & automation

n8n handles the "gateway" side of ingestion (docs/ARCHITECTURE.md §3.7): receiving
raw lab data via webhooks, validating it, and enqueuing analyses.

Export workflows here as JSON so they're versioned. Planned:

- `ingest-instrument-csv.json` — webhook → validate against a test schema →
  create `dataset` → optionally auto-queue an analysis.
- `batch-import.json` — scheduled import of a batch of files.
- `notify-report-sealed.json` — notify stakeholders when a report is sealed.

Webhooks call the gateway (`POST /api/webhooks/ingest`) with a shared secret
(`N8N_WEBHOOK_SECRET`). Never let ingestion bypass Pydantic validation.
