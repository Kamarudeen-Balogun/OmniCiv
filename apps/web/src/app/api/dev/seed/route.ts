import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { timingSafeEqual } from "node:crypto";
import { getDbContext, type DbContext } from "@/lib/db/context";
import { getAdminClient } from "@/lib/supabase/admin";
import { DEMO_USER_ID, DEMO_WORKSPACE_ID } from "@/lib/demo";
import { syncReferenceCatalog } from "@/lib/db/catalog-sync";
import {
  getTestingExamples,
  refreshTestingExample,
} from "@/lib/db/testing-seed";
import { METHODS } from "@/lib/data/methods";
import { COURSES } from "@/lib/data/learn";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Session admins can use Settings even when a separate ops token is configured.
 * Ops token requests target the established testing identity; no caller-supplied user IDs. */
async function authorizedContext(req: Request): Promise<DbContext | null> {
  const expected = process.env.SEED_TOKEN;
  const provided = req.headers.get("x-seed-token");
  if (
    expected &&
    provided &&
    Buffer.byteLength(expected) === Buffer.byteLength(provided) &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(provided))
  ) {
    return {
      db: getAdminClient(),
      userId: DEMO_USER_ID,
      workspaceId: DEMO_WORKSPACE_ID,
      isDemo: true,
    };
  }
  try {
    const ctx = await getDbContext();
    const { data, error } = await ctx.db
      .from("profiles")
      .select("role_global")
      .eq("id", ctx.userId)
      .maybeSingle();
    return !error && data?.role_global === "admin" ? ctx : null;
  } catch {
    return null;
  }
}

/** Read-only plan. Each catalog batch / example is a separate POST for real progress.
 * The whole handler is guarded: an uncaught throw here used to surface as a
 * bare 500 with no JSON body, which the Settings UI could only report as
 * "Request failed (500)". Every failure now carries the real message. */
export async function GET(req: Request) {
  const limited = rateLimitGuard(req, "dev-seed", 10, 60_000);
  if (limited) return limited;
  try {
    if (!(await authorizedContext(req)))
      return NextResponse.json(
        { ok: false, error: "Admin access required." },
        { status: 403 },
      );
    return NextResponse.json({
      ok: true,
      examples: getTestingExamples(),
      catalog: [
        { part: "methods", title: "Methods" },
        { part: "library", title: "Materials and standards" },
        ...COURSES.map((course) => ({
          part: "course",
          id: course.id,
          title: course.title,
        })),
      ],
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Update failed.",
      },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const limited = rateLimitGuard(req, "dev-seed", 10, 60_000);
  if (limited) return limited;
  try {
    // Auth runs inside the try block: a throw here used to escape as a bare
    // 500 with no JSON body (same "Request failed (500)" as the plan GET).
    const ctx = await authorizedContext(req);
    if (!ctx)
      return NextResponse.json(
        { ok: false, error: "Admin access required." },
        { status: 403 },
      );
    const url = new URL(req.url);
    const scope = url.searchParams.get("scope") ?? "catalog";
    if (scope === "examples") {
      const key = url.searchParams.get("module") ?? "";
      const exampleId = url.searchParams.get("example") ?? undefined;
      if (!getTestingExamples().some((m) => m.key === key && m.exampleId === exampleId)) {
        return NextResponse.json(
          { ok: false, error: "Choose a registered testing module." },
          { status: 400 },
        );
      }
      const analysis = await refreshTestingExample(ctx, key, exampleId);
      return NextResponse.json({ ok: true, scope, analysis });
    }
    if (scope !== "catalog")
      return NextResponse.json(
        { ok: false, error: "Choose catalog or examples." },
        { status: 400 },
      );
    const part = url.searchParams.get("part");
    const course = url.searchParams.get("course");
    if (part && !["methods", "library", "course"].includes(part)) {
      return NextResponse.json(
        { ok: false, error: "Unknown catalog batch." },
        { status: 400 },
      );
    }
    if (part === "course" && !COURSES.some((c) => c.id === course)) {
      return NextResponse.json(
        { ok: false, error: "Unknown course." },
        { status: 400 },
      );
    }
    const seeded = await syncReferenceCatalog(
      part === "methods"
        ? { methodIds: METHODS.map((m) => m.id) }
        : part === "library"
          ? { methodIds: [], courseIds: [], includeLibrary: true }
          : part === "course"
            ? { courseIds: [course!] }
            : {},
    );
    return NextResponse.json({ ok: true, scope, seeded });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Update failed.",
      },
      { status: 500 },
    );
  }
}
