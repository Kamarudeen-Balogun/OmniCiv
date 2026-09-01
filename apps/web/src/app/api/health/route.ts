import { NextResponse } from "next/server";
import { checkEngineHealth } from "@/lib/compute/health";
import { engineBaseUrl, publicEngineUrl } from "@/lib/compute/engine-url";

// Live, no-store readiness probe for the deterministic compute engine, callable
// from client components (the sidebar status pill, the run-failure wake panel).
// It wraps the server-only checkEngineHealth() and adds `directUrl` — the
// engine's own public URL — so the UI can offer an honest "open it directly"
// fallback, plus `target`/`configured` diagnostics: open /api/health in the
// browser to see the exact origin the server will call, which is the fastest way
// to catch a wrong COMPUTE_URL. Behind auth like every /api route; never cached.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const health = await checkEngineHealth();
  const target = engineBaseUrl();
  return NextResponse.json(
    {
      online: health.online,
      version: health.version,
      directUrl: publicEngineUrl(),
      // Diagnostics. The compute URL is a public Render URL, so echoing the
      // resolved target leaks nothing and makes a misconfig obvious at a glance.
      configured: Boolean(target),
      target,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
