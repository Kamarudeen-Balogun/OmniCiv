import "server-only";
import { getAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/db/database.types";

/**
 * The audit trail — `audit_log` has existed since 0001 but was never written.
 *
 * Writes go through the service-role client: the table's only policy is a
 * member-read SELECT ("writes via service_role"), so a user-scoped client
 * cannot insert. Best-effort by design: an audit failure is logged to the
 * server console and never fails the user's action — the primary write
 * (sign-off, verification) already succeeded; a missing audit row is honest
 * to report, not fatal. `actorId` is null for public actions (a visitor
 * verifying a shared report has no identity); `before`/`after` carry the
 * state change as plain JSON.
 */
export type AuditAction =
  | "report_submitted"
  | "report_reviewed"
  | "report_approved"
  | "report_sealed"
  | "report_sent_back"
  | "report_reopened"
  | "report_archived"
  | "report_unarchived"
  | "report_verified"
  | "analysis_restored";

export async function recordAudit(input: {
  action: AuditAction;
  targetType: "report" | "analysis";
  targetId: string;
  workspaceId: string | null;
  actorId: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}): Promise<boolean> {
  try {
    const db = getAdminClient();
    const { error } = await db.from("audit_log").insert({
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId,
      workspace_id: input.workspaceId,
      actor_id: input.actorId,
      before: (input.before ?? null) as Json | null,
      after: (input.after ?? null) as Json | null,
    });
    if (error) {
      console.error(`recordAudit(${input.action}): ${error.message}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error(
      `recordAudit(${input.action}): ${e instanceof Error ? e.message : "unknown error"}`,
    );
    return false;
  }
}
