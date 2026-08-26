import { NextResponse } from "next/server";
import { runCompute, type ComputeBody } from "@/lib/compute/run";

/**
 * Compute proxy. Thin HTTP wrapper over `runCompute` (lib/compute/run.ts), which
 * owns the engine call, the WorkedExample mapping, and the fallback. This route
 * returns only what the wizard renders — `{ source, example }` — while the save
 * path calls `runCompute` directly to also capture the input hash / engine
 * version it needs for provenance. Node runtime: the runner uses node:crypto.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as ComputeBody;
  const outcome = await runCompute(body);
  return NextResponse.json({ source: outcome.source, example: outcome.example });
}
