import { NextResponse } from "next/server";
import { rateLimitGuard } from "@/lib/rate-limit";
import { timingSafeEqual } from "node:crypto";
import { getAdminClient } from "@/lib/supabase/admin";
import { getDbContext, type DbContext } from "@/lib/db/context";
import { DEMO_USER_ID, DEMO_WORKSPACE_ID } from "@/lib/demo";
import {
  getTestingExamples,
  refreshTestingExample,
} from "@/lib/db/testing-seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Refresh the testing account's saved calculation examples, in-app
 * (POST /api/admin/refresh-testing-account).
 *
 * WHY THIS ROUTE EXISTS
 * The 102 examples in the testing account (kayb32851@gmail.com) must be
 * re-run against the deployed engine whenever it changes. The script
 * version (infra/scripts/refresh-testing-account.cjs) needs the
 * service-role key delivered to it, and this side can no longer deliver
 * one — a fresh secret key still failed there, and no further key
 * attempts are to be made. The app's server already holds the working
 * key as a Vercel env var, so the refresh runs here instead: the
 * Settings button drives it, one example per request, and the server
 * does the work with its own key. No key is ever pasted, shown, logged
 * or stored by this feature.
 *
 * IDENTITY — always the testing account, never the caller. The older
 * /api/dev/seed examples scope runs the same refreshTestingExample but
 * with the caller's session context (the caller's workspace, the
 * caller's RLS-scoped client). That happens to land right when the
 * caller is the testing account itself, but it is the wrong identity
 * by construction: any other admin would refresh a different
 * workspace's project. This route pins the DEMO identity (the same
 * one the script uses) and verifies it before every run, exactly as
 * the script does.
 *
 * TIMEOUT — Vercel Hobby allows 60s per function, and 102 examples
 * cannot fit in one request. So this route refreshes ONE example per
 * POST (GET returns the plan), and the Settings button drives the
 * batch one by one with progress and resume, exactly like the
 * /api/dev/seed examples scope already does. A run that stops
 * part-way resumes from the examples already done.
 *
 * GATE — mirrors /api/admin/ingest-knowledge: a session admin, or the
 * ops token when one is configured. Non-admins get 403 and never see
 * the button (Settings renders it admin-only).
 */
const TESTING_ACCOUNT_EMAIL = "kayb32851@gmail.com";

/** The refresh always runs as the testing account, with the server key. */
function demoContext(): DbContext | null {
  try {
    return {
      db: getAdminClient(),
      userId: DEMO_USER_ID,
      workspaceId: DEMO_WORKSPACE_ID,
      isDemo: true,
    };
  } catch {
    return null;
  }
}

async function authorizedContext(req: Request): Promise<DbContext | null> {
  const expected = process.env.SEED_TOKEN;
  const provided = req.headers.get("x-seed-token");
  if (
    expected &&
    provided &&
    Buffer.byteLength(expected) === Buffer.byteLength(provided) &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(provided))
  ) {
    return demoContext();
  }
  try {
    const ctx = await getDbContext();
    const { data, error } = await ctx.db
      .from("profiles")
      .select("role_global")
      .eq("id", ctx.userId)
      .maybeSingle();
    return !error && data?.role_global === "admin" ? demoContext() : null;
  } catch {
    return null;
  }
}

/** Read-only plan: the examples this route can refresh, one POST each. */
export async function GET(req: Request) {
  try {
    if (!demoContext()) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "The refresh is not set up on this server — the service key is missing. Ask the owner to check the server settings.",
        },
        { status: 503 },
      );
    }
    const ctx = await authorizedContext(req);
    if (!ctx) {
      const limited = rateLimitGuard(req, "refresh-testing-account", 10, 60_000);
      if (limited) return limited;
      return NextResponse.json(
        { ok: false, error: "Admin access required." },
        { status: 403 },
      );
    }
    return NextResponse.json({ ok: true, examples: getTestingExamples() });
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
  try {
    if (!demoContext()) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "The refresh is not set up on this server — the service key is missing. Ask the owner to check the server settings.",
        },
        { status: 503 },
      );
    }
    // Auth first, same exemption as /api/dev/seed: session admins and
    // valid ops tokens skip the guard entirely, so a 102-example run
    // (1 plan GET + 102 POSTs) can finish; strangers still hit the
    // 10/min guard before the 403.
    const ctx = await authorizedContext(req);
    if (!ctx) {
      const limited = rateLimitGuard(req, "refresh-testing-account", 10, 60_000);
      if (limited) return limited;
      return NextResponse.json(
        { ok: false, error: "Admin access required." },
        { status: 403 },
      );
    }
    const url = new URL(req.url);
    const key = url.searchParams.get("module") ?? "";
    const exampleId = url.searchParams.get("example") ?? undefined;
    if (!getTestingExamples().some((m) => m.key === key && m.exampleId === exampleId)) {
      return NextResponse.json(
        { ok: false, error: "Choose a registered testing module." },
        { status: 400 },
      );
    }
    // Same identity guards as the script: the demo user must exist with
    // the expected email, and must own the demo workspace. A mismatch
    // means the server is pointed at the wrong account — fail loudly
    // instead of refreshing someone else's examples.
    const { data, error } = await ctx.db.auth.admin.getUserById(DEMO_USER_ID);
    if (error || data.user.email?.toLowerCase() !== TESTING_ACCOUNT_EMAIL) {
      return NextResponse.json(
        { ok: false, error: "Testing identity/email mismatch." },
        { status: 500 },
      );
    }
    const { data: membership, error: memberError } = await ctx.db
      .from("memberships")
      .select("role")
      .eq("user_id", DEMO_USER_ID)
      .eq("workspace_id", DEMO_WORKSPACE_ID)
      .maybeSingle();
    if (memberError || membership?.role !== "owner") {
      return NextResponse.json(
        { ok: false, error: "Testing workspace ownership mismatch." },
        { status: 500 },
      );
    }
    const analysis = await refreshTestingExample(ctx, key, exampleId);
    return NextResponse.json({ ok: true, analysis });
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
