# OmniCiv — Command reference

Every command you need to run, build, test, and operate OmniCiv, with what each
one does. OmniCiv is a **pnpm monorepo** (Next.js web app) plus a **standalone
Python compute engine**; they run as two processes in development.

> **Shell note.** The primary shell on this machine is **PowerShell**. Where a
> command needs environment variables (the Python engine does), the PowerShell
> form is given first and the bash/macOS/Linux form second. In PowerShell you set
> a variable for one command with `$env:NAME="value"; <command>`.

---

## Contents

1. [Prerequisites](#1-prerequisites)
2. [First-time setup](#2-first-time-setup)
3. [Everyday: run the app](#3-everyday-run-the-app)
4. [The Python compute engine](#4-the-python-compute-engine)
5. [Tests](#5-tests)
6. [Smoke test (verify the whole stack)](#6-smoke-test-verify-the-whole-stack)
7. [Build · typecheck · lint](#7-build--typecheck--lint)
8. [Database & catalog (Supabase)](#8-database--catalog-supabase)
9. [Docker stack](#9-docker-stack)
10. [Command cheat-sheet](#10-command-cheat-sheet)
11. [HTTP endpoints](#11-http-endpoints)

---

## 1. Prerequisites

| Tool | Version | Check |
|------|---------|-------|
| Node.js | `>=20` | `node -v` |
| pnpm | `9.x` | `pnpm -v` (install: `npm i -g pnpm@9`) |
| Python | `>=3.11` (3.12 here) | `python --version` |
| Docker | any recent (optional — only for the full container stack) | `docker -v` |

The web app and the compute engine are independent processes. In normal
development you run **both**: the engine on `:8000`, the web app on `:3000`.

---

## 2. First-time setup

```powershell
# From the repo root (D:\OmniCiv)

# 1. Install all JS workspace dependencies (apps/web + packages/*)
pnpm install

# 2. Create the web app's local env file from the template, then fill in secrets
Copy-Item apps/web/.env.local.example apps/web/.env.local
#   bash: cp apps/web/.env.local.example apps/web/.env.local

# 3. Install the compute engine's Python dependencies
python -m pip install -r services/compute/requirements.txt
```

**Fill in `apps/web/.env.local`** (it is git-ignored — never commit it):

| Variable | What it is |
|----------|------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (public) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable/anon key — safe for the browser, protected by RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only secret.** Never prefix with `NEXT_PUBLIC`, never commit |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` in dev |
| `NEXT_PUBLIC_COMPUTE_URL` / `COMPUTE_URL` | `http://localhost:8000` — where the engine listens |
| `NEXT_PUBLIC_AUTH_DISABLED` | `false` enforces the login gate (default); `true` opens the app for demo/review |
| `NEXT_PUBLIC_FEATURE_LEARN_MODE` | `true` to enable Learn mode |
| `ORCHESTRATOR_URL` | LLM/RAG service (not wired yet — leave as-is) |

> `pint` is required by the engine and is occasionally missing on a fresh Python.
> If a test errors on `import pint`, run `python -m pip install "pint>=0.24"`.

---

## 3. Everyday: run the app

Run these in **two terminals** (engine first, then web).

```powershell
# Terminal 1 — compute engine on http://localhost:8000
pnpm compute:dev

# Terminal 2 — web app on http://localhost:3000
pnpm dev
```

- **`pnpm dev`** → runs `next dev` for `@omniciv/web`. Opens the app at
  <http://localhost:3000> (Next picks the next free port if 3000 is taken).
- **`pnpm compute:dev`** → `cd services/compute && uvicorn omniciv_compute.main:app --reload --port 8000`.
  Hot-reloads on code changes.

**If `pnpm compute:dev` fails on Windows** (encoding error on the `σ`/`φ`/`°`
characters the engine prints, or the package won't import), boot it explicitly:

```powershell
$env:PYTHONIOENCODING="utf-8"; $env:PYTHONPATH="D:/OmniCiv/services/compute"; python -m uvicorn omniciv_compute.main:app --host 127.0.0.1 --port 8000
```
```bash
# bash / macOS / Linux
PYTHONIOENCODING=utf-8 PYTHONPATH="$(pwd)/services/compute" python -m uvicorn omniciv_compute.main:app --host 127.0.0.1 --port 8000
```

With the engine **down**, the app still runs — every analysis just shows the
honest *"Analysis didn't run"* state with a **Rerun** button, never a fake
default number.

---

## 4. The Python compute engine

The engine (`services/compute`, package `omniciv_compute`) is the
zero-hallucination zone: all arithmetic runs here, deterministically. App module
is `omniciv_compute.main:app`, port `8000`.

```powershell
# Boot (auto-reload) — see §3 for the Windows-safe form
pnpm compute:dev

# Health check (should print {"status":"ok","engine_version":"..."} )
curl http://localhost:8000/health

# List every registered module and its input schema
curl http://localhost:8000/modules
```

**Why the env vars (Windows):**
- `PYTHONIOENCODING=utf-8` — the engine emits `σ`, `φ`, `°`, `·` in its worked
  steps; Windows' default cp1252 console encoding throws without this.
- `PYTHONPATH=.../services/compute` — the package isn't `pip install`-ed, so
  Python needs the path to find `omniciv_compute`.

---

## 5. Tests

The engine ships **104 golden tests** across the **15 live modules** — each
checked against a textbook / standard worked example.

```powershell
# Run the whole suite (from the repo root)
$env:PYTHONIOENCODING="utf-8"; $env:PYTHONPATH="D:/OmniCiv/services/compute"; python -m pytest services/compute/tests -q

# Run one module's tests
$env:PYTHONIOENCODING="utf-8"; $env:PYTHONPATH="D:/OmniCiv/services/compute"; python -m pytest services/compute/tests/test_beam.py -q
```
```bash
# bash equivalent
PYTHONIOENCODING=utf-8 PYTHONPATH="$(pwd)/services/compute" python -m pytest services/compute/tests -q
```

Expected tail: `104 passed`. Test files live in
[services/compute/tests/](services/compute/tests/) — one `test_<module>.py` per
live module (triaxial, beam, atterberg, compaction, particle-size, direct-shear,
rc-beam-flexure, manning, concrete-strength, traverse-bowditch, vertical-curve,
do-sag, hydraulic-jump, flexural-strength, column-buckling).

---

## 6. Smoke test (verify the whole stack)

There is **no bundled `smoke` command** — this is the recommended sequence to
confirm a working install end-to-end. Each step states what it proves.

```powershell
# 1. Engine unit tests — proves the deterministic math is correct
$env:PYTHONIOENCODING="utf-8"; $env:PYTHONPATH="D:/OmniCiv/services/compute"; python -m pytest services/compute/tests -q
#    → expect: 104 passed

# 2. Web typecheck — proves the app compiles (no type/route errors)
pnpm typecheck
#    → expect: no output

# 3. Boot the engine (Terminal 1), then check it answers
pnpm compute:dev
curl http://localhost:8000/health
#    → expect: {"status":"ok","engine_version":"..."}

# 4. Boot the web app (Terminal 2) and open it
pnpm dev
#    → open http://localhost:3000 ; log in ; run one analysis end-to-end.
#      A live result with visible worked steps proves the app↔engine path.
```

Steps 1–2 are offline and fast (good for CI / pre-commit). Steps 3–4 need the
two servers running and exercise the real HTTP path.

---

## 7. Build · typecheck · lint

Run from the repo root. `pnpm -r` fans the script out across every workspace
package that defines it.

| Command | What it does |
|---------|--------------|
| `pnpm build` | `pnpm -r build` → production build of every package (`next build` for the web app). |
| `pnpm typecheck` | `pnpm -r typecheck` → `tsc --noEmit` on the web app. Clean = no output. |
| `pnpm lint` | `pnpm -r lint` → `next lint` on the web app. |

Run just the web app's version directly:

```powershell
pnpm --filter @omniciv/web build
pnpm --filter @omniciv/web typecheck   # or, inside apps/web:  npx tsc --noEmit
pnpm --filter @omniciv/web lint
```

Python lint/type (dev extras — `pip install ruff mypy` first):

```powershell
ruff check services/compute
mypy services/compute/omniciv_compute
```

---

## 8. Database & catalog (Supabase)

Postgres schema lives in [supabase/migrations/](supabase/migrations/) — **28
migrations**, applied in order (`0001_*` … `0028_*`). Migrations are applied
through the Supabase project (dashboard SQL, CLI, or the migration tooling); the
Docker `db` service auto-applies them on first boot from an empty volume.

**Re-seed the method catalog** — required whenever a method is flipped to `live`
in `apps/web/src/lib/data/methods.ts`, or the catalog will still show it as
planned:

```
Visit  http://localhost:3000/api/dev/seed  while logged in.
```

This upserts `method_domains`, `method_catalog`, materials, demo projects, and
standards from the code. **With auth on it requires a signed-in session** — open
it in the browser after logging in (a bare `curl` without the session cookie is
rejected).

---

## 9. Docker stack

Brings up the whole platform in containers (web, orchestrator, compute, Postgres
+ pgvector, n8n). Requires a repo-root `.env` (see `docker-compose.yml`).

| Command | What it does |
|---------|--------------|
| `pnpm stack:up` | `docker compose up` — starts web (`:3000`), orchestrator (`:8080`), compute (`:8000`), db (`:54322`→5432), n8n (`:5678`). |
| `pnpm stack:down` | `docker compose down` — stops and removes the containers. |

The `compute` container is hardened (no network egress, read-only FS, memory and
PID limits) to match the production sandbox posture.

---

## 10. Command cheat-sheet

| Command | Runs | Purpose |
|---------|------|---------|
| `pnpm install` | root | Install JS workspace deps |
| `pnpm dev` | `apps/web` | Web app dev server, `:3000` |
| `pnpm compute:dev` | `services/compute` | Compute engine (uvicorn), `:8000` |
| `pnpm build` | all | Production build |
| `pnpm typecheck` | all | `tsc --noEmit` |
| `pnpm lint` | all | `next lint` |
| `pnpm stack:up` / `:down` | root | Full Docker stack up/down |
| `python -m pytest services/compute/tests -q` | — | Engine golden tests (104) |
| `curl :8000/health` | — | Engine liveness |
| `curl :8000/modules` | — | List engine modules |
| `/api/dev/seed` (browser, logged in) | — | Re-seed method catalog |

---

## 11. HTTP endpoints

**Compute engine** (`services/compute`, `:8000`):

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | Liveness + engine version |
| GET | `/modules` | List registered modules and input schemas |
| POST | `/validate/{module_key}` | Dry-run input validation (no compute) |
| POST | `/compute/{module_key}` | Run a computation — body `{ inputs, standard_citation }` |

**Web app API routes** (`apps/web`, `:3000`, under `/api`):

| Path | Purpose |
|------|---------|
| `/api/compute` | Server-side proxy from the app to the compute engine |
| `/api/dev/seed` | Re-seed the catalog & demo data (auth required) |
| `/api/human-challenge` | Signup human-verification check |
| `/api/search` | Catalog / content search |

---

*Keep this file in sync when scripts change in the root `package.json`,
`apps/web/package.json`, or `services/compute/pyproject.toml`.*
