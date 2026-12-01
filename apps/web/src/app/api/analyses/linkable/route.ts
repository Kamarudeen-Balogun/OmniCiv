import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { fetchLinkableAnalyses } from "@/lib/db/projects";

/**
 * Linkable saved analyses for the load-combination wizard: every saved
 * analysis in the workspace with its structured headline results (key,
 * value, unit), so a load case can link its characteristic value to a real
 * solved number instead of re-typing it. Workspace-scoped like every /api
 * route; never cached.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const limited = rateLimitGuard(req, "linkable", 60, 60_000);
  if (limited) return limited;
  try {
    const analyses = await fetchLinkableAnalyses();
    return NextResponse.json({ analyses }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not load saved analyses.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
