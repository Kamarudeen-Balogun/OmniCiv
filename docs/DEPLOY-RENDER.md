# Deploy OmniCiv on Render (free tier)

OmniCiv is **two services** and Render can host **both for free**:

| Service | Folder | Render type | Free? |
|---|---|---|---|
| Web app (Next.js) | `apps/web` | Web Service (Node) | ✅ |
| Compute engine (FastAPI) | `services/compute` | Web Service (Docker) | ✅ |

They talk **server-to-server** (the Next.js server calls the engine — the browser never does), so there is **no CORS to configure**.

> **Free-tier reality.** Each free service sleeps after ~15 min idle and takes ~1 min to wake (cold start). You get **750 instance-hours/month shared** across both services — fine for personal/demo use because they sleep when idle. **No credit card required.** The engine runs on **512 MB**; OmniCiv's computations are tiny so it fits, and if it ever runs out of memory the app shows the honest "didn't run · Rerun" state instead of crashing.

---

## Easiest path — one-click Blueprint

A [`render.yaml`](../render.yaml) at the repo root declares both services on the free plan.

1. **Push the repo to GitHub** (Render Blueprints read `render.yaml` from your GitHub repo).
2. Render dashboard → **New ▸ Blueprint** → pick this repo.
3. Render creates both services and prompts for the **two secrets** — paste them from Supabase → Project Settings → API:
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — the **publishable** key (`sb_publishable_…`)
   - `SUPABASE_SERVICE_ROLE_KEY` — the **service-role** secret (server-only)
4. Click **Apply**. The engine builds (Docker) and the web app builds (pnpm). Both go live at `https://omniciv-compute.onrender.com` and `https://omniciv-web.onrender.com`.

> If either service name was already taken, Render appends a suffix to the URL. In that case, open the **web** service → Environment, and correct `NEXT_PUBLIC_APP_URL` (its own URL) and `COMPUTE_URL` (the engine's URL), then redeploy.

---

## Manual path (if you prefer clicking, not the Blueprint)

### 1. Compute engine
New ▸ **Web Service** → this repo. **Runtime:** Docker · **Root Directory:** `services/compute` · **Instance:** Free · **Health Check Path:** `/health`. No env vars needed. Deploy, then visit `…/health` → `{"status":"ok"}`.

### 2. Web app
New ▸ **Web Service** → same repo. **Runtime:** Node · **Root Directory:** *(blank = repo root)* · **Instance:** Free.
- **Build Command:** `corepack enable && pnpm install --frozen-lockfile && pnpm build`
- **Start Command:** `pnpm --filter @omniciv/web start`
- **Environment variables** (⚠️ `NEXT_PUBLIC_*` are baked in at **build** time — set them before the first deploy):

| Key | Value |
|---|---|
| `NODE_VERSION` | `20` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://fdphksquwusmblpiumwp.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | your service-role secret (server-only) |
| `NEXT_PUBLIC_APP_URL` | your web URL, e.g. `https://omniciv-web.onrender.com` |
| `COMPUTE_URL` | the engine URL, e.g. `https://omniciv-compute.onrender.com` |
| `NEXT_PUBLIC_AUTH_DISABLED` | `false` |
| `NEXT_PUBLIC_FEATURE_LEARN_MODE` | `true` |
| `NEXT_PUBLIC_FEATURE_OFFLINE_PYODIDE` | `false` |

`SUPABASE_SERVICE_ROLE_KEY` is required **even with auth on** — the public share-link path (`/r/<token>`) uses it. Skip `NEXT_PUBLIC_COMPUTE_URL` and `ORCHESTRATOR_URL`.

---

## Point Supabase Auth at the live domain

Supabase → **Authentication → URL Configuration** (or logins/redirects fail on the live site):

- **Site URL** = your web URL (`https://omniciv-web.onrender.com`)
- **Redirect URLs** → add `https://omniciv-web.onrender.com/auth/callback`

Your account is already confirmed; only configure SMTP if you turn email-confirmation back on for new signups.

---

## Verify

1. `https://omniciv-compute.onrender.com/health` → `{"status":"ok"}`
2. Open the web URL → redirected to `/login` → sign in → your projects/analyses show (same Supabase DB as local).
3. Run a **Circular curve setting-out** analysis → real numbers + plot ⇒ the web↔engine link works.

*(First visit after idle takes ~1 min while free services wake — this is normal.)*

---

## If the engine struggles on 512 MB

The web app is unaffected — only move the engine. A good free option with far more RAM is **Hugging Face Spaces** (Docker template, ~16 GB free): deploy `services/compute` there, then set the web service's `COMPUTE_URL` to the Space's URL. Nothing else changes.
