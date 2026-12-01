import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { timingSafeEqual } from "node:crypto";
import { getDbContext } from "@/lib/db/context";
import { orchestratorBaseUrl } from "@/lib/orchestrator/orchestrator-url";

/**
 * Rebuild the standards search index (POST /ingest-knowledge on the
 * orchestrator), from Settings' "Rebuild standards search" button.
 *
 * Admin gate mirrors the /api/dev/seed route: a session admin, or the ops
 * token when one is configured. The orchestrator does the work — reads
 * the library from Supabase, chunks it, embeds it, upserts it — and
 * reports honest counts (embedded: 0 + an error when no embedding key
 * is set; the content rows still land for keyword search).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function authorized(req: Request): Promise<boolean> {
  const expected = process.env.SEED_TOKEN;
  const provided = req.headers.get("x-seed-token");
  if (
    expected &&
    provided &&
    Buffer.byteLength(expected) === Buffer.byteLength(provided) &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(provided))
  ) {
    return true;
  }
  try {
    const ctx = await getDbContext();
    const { data, error } = await ctx.db
      .from("profiles")
      .select("role_global")
      .eq("id", ctx.userId)
      .maybeSingle();
    return !error && data?.role_global === "admin";
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "ingest-knowledge", 10, 60_000);
  if (limited) return limited;
  if (!(await authorized(req))) {
    return NextResponse.json(
      { ok: false, error: "Admin access required." },
      { status: 403 },
    );
  }
  const base = orchestratorBaseUrl();
  if (!base) {
    return NextResponse.json(
      { ok: false, error: "Standards search is not set up yet — the orchestrator service has no URL configured." },
      { status: 503 },
    );
  }
  let res: Response;
  try {
    res = await fetch(`${base}/ingest-knowledge`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
      signal: AbortSignal.timeout(280_000),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "The standards service couldn't be reached — it may be waking up after idle. Try again in a minute." },
      { status: 503 },
    );
  }
  const body = (await res.json().catch(() => ({}))) as {
    ok?: unknown;
    counts?: unknown;
    unavailable?: unknown;
  };
  if (!res.ok || body.ok !== true) {
    return NextResponse.json(
      {
        ok: false,
        error:
          typeof body.unavailable === "string" && body.unavailable
            ? body.unavailable
            : "The standards index could not be rebuilt.",
      },
      { status: 502 },
    );
  }
  return NextResponse.json({ ok: true, counts: body.counts ?? null });
}
