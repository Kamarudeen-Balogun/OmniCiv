import { NextResponse } from "next/server";
import { getComputeModules } from "@/lib/compute/run";
import {
  authenticateV1Request,
  withRateLimitHeaders,
} from "@/lib/api/auth";

/**
 * GET /api/v1/modules — the live compute modules (key, version, title,
 * domain). Any valid API key; no scope needed — the catalog is public
 * information, the key exists so usage is attributable and rate-limited.
 */
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const authed = await authenticateV1Request(req);
  if ("response" in authed) return authed.response;
  const modules = getComputeModules();
  return withRateLimitHeaders(
    NextResponse.json({ modules }),
    authed.rateLimit,
  );
}
