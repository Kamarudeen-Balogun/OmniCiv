import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { deleteProject } from "@/lib/db/projects";

/**
 * POST /api/projects/delete — the keepalive path for a scheduled project
 * delete. The client-side undo window (lib/projects/pending-delete.ts)
 * holds the delete for 30 s; if the tab closes inside that window, the
 * `beforeunload` handler fires the pending delete here with
 * `keepalive: true`, so a confirmed delete never silently survives
 * closing the tab. The same owner-only guard as the server action
 * applies (`deleteProject` refuses non-owners), so this route cannot
 * delete anything the button could not.
 */
export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "projects-delete", 10, 60_000);
  if (limited) return limited;
  const body = (await req.json().catch(() => ({}))) as { slug?: unknown };
  const slug = typeof body.slug === "string" ? body.slug : "";
  if (!slug) {
    return NextResponse.json({ error: "Missing project." }, { status: 400 });
  }
  const res = await deleteProject({ slug });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
