import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import {
  authenticateV1Request,
  hasScope,
  scopeError,
  withRateLimitHeaders,
} from "@/lib/api/auth";
import { listAccessibleProjectIds } from "@/lib/api/access";
import { corsPreflight } from "@/lib/api/cors";

/**
 * GET /api/v1/projects — the key owner's accessible projects (own
 * workspace + projects shared with them by invite). Scope: projects:read.
 * Slim shape: id, name, slug, created_at, shared (true when the project
 * lives outside the key owner's workspace).
 */
export const dynamic = "force-dynamic";

/** CORS preflight — unconditional (browsers send no key on a preflight). */
export function OPTIONS() {
  return corsPreflight();
}

export async function GET(req: Request) {
  const authed = await authenticateV1Request(req);
  if ("response" in authed) return authed.response;
  if (!hasScope(authed.auth, "projects:read")) return scopeError("projects:read");

  const admin = getAdminClient();
  const ids = await listAccessibleProjectIds(admin, authed.auth.userId);
  if (ids.length === 0) {
    return withRateLimitHeaders(
      NextResponse.json({ projects: [] }),
      authed.rateLimit,
    );
  }
  const { data: memberships } = await admin
    .from("memberships")
    .select("workspace_id")
    .eq("user_id", authed.auth.userId);
  const ownWorkspaceIds = new Set(
    (memberships ?? []).map((m) => m.workspace_id),
  );
  const { data } = await admin
    .from("projects")
    .select("id, name, slug, workspace_id, created_at")
    .in("id", ids)
    .order("created_at", { ascending: false });
  const projects = (data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug ?? p.id,
    created_at: p.created_at,
    shared: !ownWorkspaceIds.has(p.workspace_id),
  }));
  return withRateLimitHeaders(
    NextResponse.json({ projects }),
    authed.rateLimit,
  );
}
