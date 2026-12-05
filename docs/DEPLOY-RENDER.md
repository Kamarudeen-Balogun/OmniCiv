# Deploy OmniCiv — Vercel web + Render engine & assistant (free tier)

OmniCiv is **three services** on two free hosts:

| Service | Folder | Host | Live URL |
|---|---|---|---|
| Web app (Next.js) | `apps/web` | Vercel | `https://omni-civ.vercel.app` |
| Compute engine (FastAPI) | `services/compute` | Render (Docker) | `https://omniciv-engine.onrender.com` |
| Orchestrator (FastAPI) | `services/orchestrator` | Render (Docker) | `https://omniciv-assistant.onrender.com` |

They talk **server-to-server** (the Next.js server calls the engine and the orchestrator — the browser never does), so there is **no CORS to configure**.

> **Free-tier reality.** Each Render service sleeps after ~15 min idle and takes ~1 min to wake (cold start). You get **750 instance-hours/month shared** across the Render services — fine for personal/demo use because they sleep when idle. **No credit card required.** The engine runs on **512 MB**; OmniCiv's computations are tiny so it fits, and if it ever runs out of memory the app shows the honest "didn't run · Rerun" state instead of crashing.
>
> **Why the split (2026-12-05).** The old Render workspace ran out of its **500 free build minutes/month**, and deleting old builds does not free minutes — so the web moved to Vercel and the Render services moved to a new account. **Keep auto-deploy OFF on the Render services** (manual deploy from the Render dashboard after pushing) or the build minutes run out again. The web auto-deploys from Vercel on every push to `main` — never deploy it by hand.

---

## Easiest path

### 1. Web app — Vercel

Vercel dashboard → **Add New ▸ Project** → import this repo. Settings that work:

- **Root Directory:** `apps/web`
- **Framework:** Next.js
- **Build Command:** `pnpm --filter @omniciv/web build`
- **Output Directory:** `.next`
- **Install Command:** `pnpm install --frozen-lockfile`

**Environment variables** (⚠️ `NEXT_PUBLIC_*` are baked in at **build** time — set them before the first deploy):

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://fdphksquwusmblpiumwp.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your publishable key (`sb_publishable_…`) |
| `SUPABASE_SERVICE_ROLE_KEY` | your service-role secret (server-only) |
| `NEXT_PUBLIC_APP_URL` | `https://omni-civ.vercel.app` |
| `COMPUTE_URL` | `https://omniciv-engine.onrender.com` |
| `ORCHESTRATOR_URL` | `https://omniciv-assistant.onrender.com` |
| `NEXT_PUBLIC_AUTH_DISABLED` | `false` |
| `NEXT_PUBLIC_FEATURE_LEARN_MODE` | `true` |
| `NEXT_PUBLIC_FEATURE_OFFLINE_PYODIDE` | `false` |

`SUPABASE_SERVICE_ROLE_KEY` is required **even with auth on** — the public share-link path (`/r/<token>`) uses it.

### 2. Engine + orchestrator — Render Blueprint

A [`render.yaml`](../render.yaml) at the repo root declares both Render services on the free plan.

1. **Push the repo to GitHub** (Render Blueprints read `render.yaml` from your GitHub repo).
2. Render dashboard → **New ▸ Blueprint** → pick this repo.
3. Render creates both services and prompts for the **secrets** (`sync: false` in `render.yaml`) — paste them in:
   - `SUPABASE_DB_URL` — the Supabase pooler connection string (orchestrator RAG retrieval)
   - `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `NVIDIA_API_KEY`, `ZAI_API_KEY` — the orchestrator's free language providers; any key left unset is skipped, and with none set it still answers with a plain template built purely from engine numbers
4. Click **Apply**. The engine needs no env vars of its own; the orchestrator's `COMPUTE_URL` is already set in `render.yaml` to `https://omniciv-engine.onrender.com`.
5. **Turn auto-deploy OFF** on both Render services (dashboard → Settings → Auto-Deploy → Off) and deploy manually whenever the code changes. The web needs no manual deploy — Vercel does it on push.

> If a service name was already taken, Render appends a suffix to the URL. In that case, correct the matching URL in the Vercel env vars (`COMPUTE_URL`, `ORCHESTRATOR_URL`) and in `render.yaml`, then redeploy.

---

## Manual path (if you prefer clicking, not the Blueprint)

### 1. Compute engine
New ▸ **Web Service** → this repo. **Runtime:** Docker · **Root Directory:** `services/compute` · **Instance:** Free · **Health Check Path:** `/health`. No env vars needed. Deploy, then visit `…/health` → `{"status":"ok"}`.

### 2. Orchestrator
New ▸ **Web Service** → same repo. **Runtime:** Docker · **Root Directory:** `services/orchestrator` · **Instance:** Free · **Health Check Path:** `/health`. Env vars: `COMPUTE_URL` = `https://omniciv-engine.onrender.com`, plus `SUPABASE_DB_URL` and whichever provider keys you use (same list as the Blueprint path above).

### 3. Web app
On Vercel, exactly as in step 1 above.

---

## Point Supabase Auth at the live domain

Supabase → **Authentication → URL Configuration** (or logins/redirects fail on the live site):

- **Site URL** = `https://omni-civ.vercel.app`
- **Redirect URLs** → add `https://omni-civ.vercel.app/auth/callback`

Your account is already confirmed; only configure SMTP if you turn email-confirmation back on for new signups.

---

## Verify

1. `https://omniciv-engine.onrender.com/health` → `{"status":"ok"}`
2. `https://omniciv-assistant.onrender.com/health` → `{"status":"ok"}`
3. Open `https://omni-civ.vercel.app` → redirected to `/login` → sign in → your projects/analyses show (same Supabase DB as local).
4. Run a **Circular curve setting-out** analysis → real numbers + plot ⇒ the web↔engine link works.

*(First visit after idle takes ~1 min while free services wake — this is normal.)*

---

## If the engine struggles on 512 MB

The web app is unaffected — only move the engine. A good free option with far more RAM is **Hugging Face Spaces** (Docker template, ~16 GB free): deploy `services/compute` there, then set `COMPUTE_URL` to the Space's URL in the Vercel env vars **and** on the orchestrator service in Render. Nothing else changes.
