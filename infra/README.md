# infra/ — infrastructure & tooling

Deployment and developer tooling that isn't part of an app or service.

```
infra/
├── docker/   # extra Dockerfiles / compose overrides (base compose is at repo root)
└── scripts/  # setup, seeding, ingestion, and maintenance scripts
```

## Environments (docs/ARCHITECTURE.md §9)

- **Local:** `docker compose up` at the repo root brings up web + orchestrator +
  compute + db (pgvector) + n8n.
- **Staging:** per-branch preview deploys.
- **Production:** managed web (Vercel) + container-hosted compute/orchestrator +
  Supabase. Compute runs in a hardened sandbox (gVisor/Firecracker).

Secrets come from environment variables (`.env`, never committed).
