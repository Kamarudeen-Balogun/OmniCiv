import "server-only";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/db/database.types";
import { getAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient, getSessionUser } from "@/lib/supabase/server";
import { AUTH_DISABLED } from "@/lib/flags";
import { DEMO_USER_ID, DEMO_WORKSPACE_ID } from "@/lib/demo";

/**
 * The identity + Supabase client that a server component / action should use to
 * read and write live data.
 *
 *  - Demo mode (auth off): the service-role admin client (bypasses RLS), scoped
 *    explicitly to the seeded demo workspace/user. We MUST filter by these ids
 *    in every query because the admin client sees everything.
 *  - Auth mode (later): the request-scoped cookie client. RLS enforces the scope
 *    for us, but we still return the resolved ids so callers can attribute writes.
 *
 * This is the single choke point that lets the data layer be written once and
 * work in both worlds.
 */
export type DbContext = {
  db: SupabaseClient<Database>;
  userId: string;
  workspaceId: string;
  /** True when running without a session (service-role, demo identity). */
  isDemo: boolean;
};

/**
 * Memoized per request (React `cache`): resolving the context costs a
 * `getUser()` round trip to the Auth server plus a `memberships` query, and
 * every data-layer function in a render used to pay for both independently —
 * five parallel dashboard fetchers meant five identical Auth calls and five
 * identical membership lookups per page load. The identity and workspace
 * cannot change mid-request, so one resolution serves the whole render (or
 * the whole server-action invocation). Callers that inject an explicit `ctx`
 * (e.g. `persistAnalysis`) bypass this entirely and are unaffected.
 */
export const getDbContext = cache(async (): Promise<DbContext> => {
  if (AUTH_DISABLED) {
    return {
      db: getAdminClient(),
      userId: DEMO_USER_ID,
      workspaceId: DEMO_WORKSPACE_ID,
      isDemo: true,
    };
  }

  // Auth mode: use the caller's session; RLS does the scoping.
  const db = getSupabaseServerClient();
  const user = await getSessionUser();
  if (!db || !user) {
    // Should not happen behind the auth middleware, but fail closed rather than
    // silently leaking the demo workspace to an unauthenticated request.
    throw new Error("No authenticated session while auth is enabled.");
  }
  // Resolve the user's active workspace (owner membership first, else any).
  const { data: memberships } = await db
    .from("memberships")
    .select("workspace_id, role")
    .eq("user_id", user.id);
  const owned = memberships?.find((m) => m.role === "owner") ?? memberships?.[0];
  if (!owned?.workspace_id) {
    // Fail closed. A signed-in user with no membership must NEVER fall back to
    // another tenant's workspace (that would be a cross-tenant data leak). The
    // signup trigger (handle_new_user → personal workspace → owner membership)
    // guarantees a membership, so this is unreachable in normal operation; if it
    // ever fires, provisioning is broken and we stop rather than leak data.
    throw new Error(
      `No workspace provisioned for user ${user.id}. Expected an owner membership from the signup trigger.`,
    );
  }
  const workspaceId = owned.workspace_id;
  // The ssr client is untyped (SupabaseClient); the data layer expects the
  // typed schema. Same runtime object — safe to present as the typed client.
  return {
    db: db as unknown as SupabaseClient<Database>,
    userId: user.id,
    workspaceId,
    isDemo: false,
  };
});
