import { NextResponse } from "next/server";
import { checkEngineHealth } from "@/lib/compute/health";

// Live, no-store readiness probe for the deterministic compute engine, callable
// from client components (the sidebar status pill, the run-failure wake panel).
// It just wraps the server-only checkEngineHealth() and adds `directUrl` — the
// engine's own public URL — so the UI can offer an honest "open it directly"
// fallback. Behind auth like every other /api route; no result is cached.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Only expose an https engine URL to the browser (never an internal host:port). */
function publicEngineUrl(): string | undefined {
  const url = process.env.NEXT_PUBLIC_COMPUTE_URL ?? process.env.COMPUTE_URL;
  return url && /^https:\/\//i.test(url) ? url.replace(/\/+$/, "") : undefined;
}

export async function GET() {
  const health = await checkEngineHealth();
  return NextResponse.json(
    { online: health.online, version: health.version, directUrl: publicEngineUrl() },
    { headers: { "cache-control": "no-store" } },
  );
}
