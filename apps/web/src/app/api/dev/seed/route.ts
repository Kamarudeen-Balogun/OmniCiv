import { NextResponse } from "next/server";
import { runSeed } from "@/lib/db/seed";
import { AUTH_DISABLED } from "@/lib/flags";

/**
 * Dev-only endpoint that populates the demo workspace from the curated
 * catalogs (see lib/db/seed.ts). Run it once with the dev server up:
 *
 *   GET  /api/dev/seed            (open it in the browser)
 *   POST /api/dev/seed
 *
 * Authorization:
 *  - If SEED_TOKEN is set, it is required (?token=… or the x-seed-token header).
 *  - Otherwise it is allowed only outside production, or while auth is disabled
 *    (demo mode) — which is exactly when we need to build up live data to review.
 * It never runs unguarded in a real production deployment.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(req: Request): boolean {
  const token = process.env.SEED_TOKEN;
  if (token) {
    const url = new URL(req.url);
    const provided = url.searchParams.get("token") ?? req.headers.get("x-seed-token");
    return provided === token;
  }
  return process.env.NODE_ENV !== "production" || AUTH_DISABLED;
}

async function handle(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 403 });
  }
  try {
    const seeded = await runSeed();
    return NextResponse.json({ ok: true, seeded });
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
