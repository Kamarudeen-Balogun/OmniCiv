import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { fetchAnalysisBySlug } from "@/lib/db/analyses";
import { engineBaseUrl } from "@/lib/compute/engine-url";

/**
 * Excel export proxy. Loads the saved analysis's stored inputs + module key,
 * asks the engine's POST /export/xlsx/{module_key} to re-run them, and streams
 * the .xlsx back. The file is always the engine's own fresh computation — never
 * a stale snapshot, and never built from values posted by the browser.
 *
 * Honest failure, by design: when the engine can't be reached (asleep on the
 * free tier, or down) the route answers 503 with a plain message instead of
 * producing a file from old numbers. The button surfaces that message.
 *
 * Node runtime: the engine call is a plain fetch with a generous timeout — a
 * cold start takes ~1 min, and the request itself wakes the service.
 */
export const runtime = "nodejs";

const XLSX_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
// Cold start on the free tier takes ~1 min; give the engine room to wake.
const ENGINE_TIMEOUT_MS = 120_000;

function safeSlug(v: string): string {
  return v.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 80) || "analysis";
}

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "analyses-xlsx", 30, 60_000);
  if (limited) return limited;
  const body = (await req.json().catch(() => ({}))) as {
    projectSlug?: unknown;
    analysisSlug?: unknown;
  };
  const projectSlug = typeof body.projectSlug === "string" ? body.projectSlug : "";
  const analysisSlug = typeof body.analysisSlug === "string" ? body.analysisSlug : "";
  if (!projectSlug || !analysisSlug) {
    return NextResponse.json({ error: "Missing project or analysis." }, { status: 400 });
  }

  let detail;
  try {
    detail = await fetchAnalysisBySlug(projectSlug, analysisSlug);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not load the analysis.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
  if (!detail) {
    return NextResponse.json({ error: "Analysis not found." }, { status: 404 });
  }
  if (!detail.inputPayload) {
    return NextResponse.json(
      { error: "This analysis has no stored inputs to export." },
      { status: 422 },
    );
  }

  const base = engineBaseUrl();
  if (!base) {
    return NextResponse.json(
      { error: "The compute engine is not configured." },
      { status: 503 },
    );
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ENGINE_TIMEOUT_MS);
    let res: Response;
    try {
      res = await fetch(`${base}/export/xlsx/${encodeURIComponent(detail.methodKey)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ inputs: detail.inputPayload }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) {
      if (res.status === 422) {
        return NextResponse.json(
          { error: "The engine could not run these inputs, so there is no spreadsheet to download." },
          { status: 422 },
        );
      }
      return NextResponse.json(
        { error: "The compute engine returned an error — no spreadsheet was made." },
        { status: 502 },
      );
    }
    const buf = await res.arrayBuffer();
    const filename = `${safeSlug(projectSlug)}-${safeSlug(analysisSlug)}.xlsx`;
    return new NextResponse(buf, {
      headers: {
        "content-type": XLSX_TYPE,
        "content-disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "The compute engine couldn't be reached — it may be waking up after idle. Try again in a minute.",
      },
      { status: 503 },
    );
  }
}
