import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { narrateReport } from "@/lib/orchestrator/report-narrate";

/**
 * Report narration proxy. Loads the compiled report's sections (each a
 * stored engine result) and asks the orchestrator to narrate the whole
 * report in plain language for a non-engineer client. The numbers always
 * come from the stored results — never from values posted by the browser,
 * and never from the language model (the orchestrator's number guard
 * checks the draft against every section at once, server-side).
 *
 * Honest failure, by design: when the orchestrator is not configured or
 * cannot be reached, the route answers 503 with a plain message instead
 * of producing a summary from old or invented numbers.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "reports-narrate", 30, 60_000);
  if (limited) return limited;
  const body = (await req.json().catch(() => ({}))) as {
    projectSlug?: unknown;
    reportSlug?: unknown;
  };
  const projectSlug = typeof body.projectSlug === "string" ? body.projectSlug : "";
  const reportSlug = typeof body.reportSlug === "string" ? body.reportSlug : "";
  if (!projectSlug || !reportSlug) {
    return NextResponse.json({ error: "Missing project or report." }, { status: 400 });
  }
  try {
    const narration = await narrateReport(projectSlug, reportSlug);
    return NextResponse.json(narration);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Could not narrate this report.";
    // The reason lets the card tell "orchestrator asleep" (wakeable) apart
    // from "not configured" (nothing to wake) and other failures.
    const reason = msg.includes("not set up yet")
      ? "not-configured"
      : msg.includes("couldn't be reached")
        ? "unreachable"
        : "other";
    const status =
      msg.includes("not found") || msg.includes("Report not found")
        ? 404
        : reason !== "other"
          ? 503
          : 502;
    return NextResponse.json({ error: msg, reason }, { status });
  }
}
