/**
 * POST /api/classes/overall/xlsx — the lecturer's overall-best board as a
 * real .xlsx (the Overall sheet + a Per course sheet), hand-built with
 * node:zlib (see lib/classes/overall-excel.ts) so no new dependency is
 * needed.
 *
 * POST, not GET: a GET URL can be shared, cached or pre-fetched — and a
 * board is a class record, not a public page. Lecturer only (403
 * otherwise): the board is the lecturer's view; a student must never be
 * able to pull another student's scores through a download.
 */
import { NextResponse } from "next/server";
import { fetchOverallBoard } from "@/lib/db/classes";
import { buildOverallExcel } from "@/lib/classes/overall-excel";

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "overall-best"
  );
}

export async function POST() {
  const result = await fetchOverallBoard();
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 403 });
  }
  const board = result.board;
  if (board.viewerKind !== "lecturer") {
    return NextResponse.json(
      { error: "Only the lecturer can download the overall board." },
      { status: 403 },
    );
  }
  if (board.ranked.length === 0) {
    return NextResponse.json(
      { error: "No class attempts yet — there is nothing to export." },
      { status: 409 },
    );
  }
  const title = `OmniCiv overall best — ${board.classes.map((c) => c.name).join(", ")}`;
  const bytes = buildOverallExcel({
    ranked: board.ranked,
    title,
    generatedISO: new Date().toISOString(),
  });
  const stamp = new Date().toISOString().slice(0, 10);
  const fileName = `${slugify(board.classes[0]?.name ?? "overall-best")}-overall-best-${stamp}.xlsx`;
  return new NextResponse(bytes as unknown as BodyInit, {
    status: 200,
    headers: {
      "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": `attachment; filename="${fileName}"`,
      "cache-control": "no-store",
    },
  });
}
