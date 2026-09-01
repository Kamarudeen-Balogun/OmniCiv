import { NextResponse } from "next/server";
import { runSeed } from "@/lib/db/seed";
import { AUTH_DISABLED } from "@/lib/flags";
import { getSessionProfile } from "@/lib/supabase/server";

/**
 * Reseeds the demo workspace + global catalog from the curated static catalogs
 * (see lib/db/seed.ts). It is idempotent — every table upserts on a stable
 * natural key — so it is safe to re-run any time content changes.
 *
 *   GET  /api/dev/seed                 full reseed (incl. demo analyses)
 *   POST /api/dev/seed?scope=catalog   catalog only — no compute engine, instant
 *
 * Authorization (any one is sufficient):
 *  - a request carrying SEED_TOKEN (?token=… or the x-seed-token header) — CI/ops;
 *  - any request outside production, or while auth is disabled (demo) — local dev;
 *  - a signed-in user whose profile role_global is 'admin' — so it can be driven
 *    from Settings → Catalog in the app, with no raw URL or token to manage.
 * It never runs unguarded in a real production deployment.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function authorized(req: Request): Promise<boolean> {
  const token = process.env.SEED_TOKEN;
  if (token) {
    // When a token is configured it stays the gate (unchanged behavior).
    const url = new URL(req.url);
    const provided = url.searchParams.get("token") ?? req.headers.get("x-seed-token");
    return provided === token;
  }
  // No token: open outside production / in demo mode, else admins only.
  if (process.env.NODE_ENV !== "production" || AUTH_DISABLED) return true;
  const { profile } = await getSessionProfile();
  return profile?.role_global === "admin";
}

async function handle(req: Request) {
  if (!(await authorized(req))) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 403 });
  }
  // ?scope=catalog skips the compute-engine analyses loop (fast, engine-free).
  const scope = new URL(req.url).searchParams.get("scope");
  const withAnalyses = scope !== "catalog";
  try {
    const seeded = await runSeed({ analyses: withAnalyses });
    return NextResponse.json({ ok: true, scope: withAnalyses ? "full" : "catalog", seeded });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function GET(req: Request) {
  return handle(req);
}
export async function POST(req: Request) {
  return handle(req);
}
