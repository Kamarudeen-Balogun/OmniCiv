import { NextResponse } from "next/server";
import { checkOrchestratorHealth } from "@/lib/orchestrator/health";
import { orchestratorBaseUrl, publicOrchestratorUrl } from "@/lib/orchestrator/orchestrator-url";

// Live, no-store readiness probe for the orchestrator, callable from client
// components (the narration card's wake panel). Mirrors /api/health for the
// compute engine: wraps the server-only checkOrchestratorHealth() and adds
// `directUrl` — the orchestrator's own public URL — so the UI can offer an
// honest "open it directly" fallback, plus `target`/`configured`
// diagnostics. Behind auth like every /api route; never cached.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const health = await checkOrchestratorHealth();
  const target = orchestratorBaseUrl();
  return NextResponse.json(
    {
      online: health.online,
      directUrl: publicOrchestratorUrl(),
      // Diagnostics. The orchestrator URL is a public Render URL, so echoing
      // the resolved target leaks nothing and makes a misconfig obvious.
      configured: Boolean(target),
      target,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
