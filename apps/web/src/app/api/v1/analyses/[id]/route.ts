import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/admin";
import {
  authenticateV1Request,
  hasScope,
  scopeError,
  v1Error,
  withRateLimitHeaders,
} from "@/lib/api/auth";
import { canAccessProject } from "@/lib/api/access";
import { corsPreflight } from "@/lib/api/cors";

/**
 * GET /api/v1/analyses/:id — one saved analysis with its worked result
 * (result_payload), input payload and provenance. Scope: analyses:read.
 * Only analyses in projects the key owner can access; anything else is
 * 404 (never 403 — the id's existence is not leaked to a key that
 * cannot see it).
 */
export const dynamic = "force-dynamic";

/** CORS preflight — unconditional (browsers send no key on a preflight). */
export function OPTIONS() {
  return corsPreflight();
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  req: Request,
  { params }: { params: { id: string } },
) {
  const authed = await authenticateV1Request(req);
  if ("response" in authed) return authed.response;
  if (!hasScope(authed.auth, "analyses:read")) return scopeError("analyses:read");

  const analysisId = params.id;
  if (!UUID_RE.test(analysisId)) {
    return withRateLimitHeaders(
      v1Error(404, "not_found", "No such analysis."),
      authed.rateLimit,
    );
  }
  const admin = getAdminClient();
  const { data: row } = await admin
    .from("analyses")
    .select("id, slug, method_key, status, created_at, result_payload, input_payload, project_id")
    .eq("id", analysisId)
    .maybeSingle();
  if (!row || !row.result_payload) {
    return withRateLimitHeaders(
      v1Error(404, "not_found", "No such analysis."),
      authed.rateLimit,
    );
  }
  const allowed = await canAccessProject(admin, authed.auth.userId, row.project_id);
  if (!allowed) {
    return withRateLimitHeaders(
      v1Error(404, "not_found", "No such analysis."),
      authed.rateLimit,
    );
  }
  const { data: project } = await admin
    .from("projects")
    .select("id, name, slug")
    .eq("id", row.project_id)
    .maybeSingle();
  return withRateLimitHeaders(
    NextResponse.json({
      id: row.id,
      slug: row.slug ?? row.id,
      method_key: row.method_key,
      status: row.status,
      created_at: row.created_at,
      project: project
        ? { id: project.id, name: project.name, slug: project.slug ?? project.id }
        : null,
      input_payload: row.input_payload,
      result: row.result_payload,
    }),
    authed.rateLimit,
  );
}
