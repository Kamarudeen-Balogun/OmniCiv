import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { runCompute, type ComputeBody } from "@/lib/compute/run";

/**
 * Compute proxy. Thin HTTP wrapper over `runCompute` (lib/compute/run.ts), which
 * owns the engine call, the WorkedExample mapping, and the fallback. This route
 * returns what the wizard renders — `{ source, example, unavailable }`. When the
 * engine can't compute the user's inputs, `unavailable` explains why so the
 * wizard shows an honest failure instead of the bundled example. The save path
 * calls `runCompute` directly to also capture the input hash / engine version it
 * needs for provenance. Node runtime: the runner uses node:crypto.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "compute", 30, 60_000);
  if (limited) return limited;
  const body = (await req.json().catch(() => ({}))) as ComputeBody;
  const outcome = await runCompute(body);
  return NextResponse.json({
    source: outcome.source,
    example: outcome.example,
    unavailable: outcome.unavailable ?? null,
  });
}
