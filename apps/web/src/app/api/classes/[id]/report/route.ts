/**
 * GET /api/classes/[id]/report — the class report data for the downloadable
 * PDF/Word report (roster, per-course results, per-class leaderboard,
 * overall-best standing). Lecturer only (fetchClassReport enforces it).
 * The data is fetched on click, not with the page, so a class page load
 * never pays for a report nobody downloads.
 */
import { NextResponse } from "next/server";
import { fetchClassReport } from "@/lib/db/classes";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const result = await fetchClassReport(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 403 });
  }
  return NextResponse.json({ report: result.report }, { status: 200 });
}
