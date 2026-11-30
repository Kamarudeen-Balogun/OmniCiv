import "server-only";
import { randomUUID } from "crypto";
import { getDbContext } from "@/lib/db/context";
import { getAdminClient } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/db/database.types";
import type { CertificateRecord } from "@/lib/learn/certificates";

/**
 * Learn step 4 — certificates, read/write side.
 *
 * The award rule lives here and in the Learn actions: a certificate is
 * issued only when a course is PASSED under the mastery rule (test at or
 * above the pass mark AND every checkpoint complete). Issuing is idempotent
 * — one row per (user, course) — so a second pass, a retake, or a repeated
 * claim never creates a second certificate and never changes the first:
 * the row snapshots the earner's name, the course title and the score at
 * issue time.
 *
 * Graceful degradation (the step-2/3 pattern): the table only exists once
 * the owner applies the migration in the Supabase dashboard. Until then
 * every read returns empty/null and every issue is a silent no-op — the
 * course page offers to claim the certificate once the migration is
 * applied, and nothing the learner did is lost (the pass itself is still
 * recorded in `course_progress`).
 */
type DbClient = SupabaseClient<Database>;

const CODE_RE = /^[a-f0-9]{32}$/i;

function toRecord(
  row: Tables<"learn_certificates">,
  passPct: number,
): CertificateRecord {
  return {
    id: row.id,
    userId: row.user_id,
    code: row.verification_code,
    recipientName: row.recipient_name,
    courseTitle: row.course_title,
    courseSlug: row.course_slug,
    scorePct: row.score_pct,
    checkpointsTotal: row.checkpoints_total,
    lessonsTotal: row.lessons_total,
    issuedAt: row.issued_at,
    passPct,
  };
}

/** Pass mark for a course, resolved from its learning-path row. */
async function passPctFor(db: DbClient, pathId: string): Promise<number> {
  const { data } = await db.from("learning_paths").select("pass_pct").eq("id", pathId).maybeSingle();
  return data?.pass_pct ?? 70;
}

/** The current learner's certificates, newest first. Empty until the
 *  migration is applied. */
export async function fetchCertificates(): Promise<CertificateRecord[]> {
  const { db, userId } = await getDbContext();
  try {
    const { data, error } = await db
      .from("learn_certificates")
      .select("*")
      .eq("user_id", userId)
      .order("issued_at", { ascending: false });
    if (error) throw error;
    const rows = data ?? [];
    if (rows.length === 0) return [];
    const passPcts = new Map<string, number>();
    await Promise.all(
      rows.map(async (r) => passPcts.set(r.path_id, await passPctFor(db, r.path_id))),
    );
    return rows.map((r) => toRecord(r, passPcts.get(r.path_id) ?? 70));
  } catch {
    return [];
  }
}

/** How many certificates the learner holds (for the dashboard shelf). */
export async function countCertificates(): Promise<number> {
  const { db, userId } = await getDbContext();
  try {
    const { count, error } = await db
      .from("learn_certificates")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId);
    if (error) throw error;
    return count ?? 0;
  } catch {
    return 0;
  }
}

/** The current learner's certificate for one course, if issued. */
export async function fetchCertificateForCourse(
  courseSlug: string,
): Promise<CertificateRecord | null> {
  const { db, userId, workspaceId } = await getDbContext();
  try {
    const { data: path, error: pErr } = await db
      .from("learning_paths")
      .select("id,pass_pct")
      .eq("slug", courseSlug)
      .or(`workspace_id.is.null,workspace_id.eq.${workspaceId}`)
      .maybeSingle();
    if (pErr) throw pErr;
    if (!path) return null;
    const { data, error } = await db
      .from("learn_certificates")
      .select("*")
      .eq("user_id", userId)
      .eq("path_id", path.id)
      .maybeSingle();
    if (error) throw error;
    return data ? toRecord(data, path.pass_pct ?? 70) : null;
  } catch {
    return null;
  }
}

/**
 * Public read: resolve a certificate from its unguessable verification code.
 * The ONE read in this layer that bypasses workspace scoping — the code is
 * the authorization, exactly like a report share token. Returns null for a
 * malformed or unknown code, so the verification page 404s.
 */
export async function fetchCertificateByCode(code: string): Promise<CertificateRecord | null> {
  if (!CODE_RE.test(code)) return null;
  try {
    const db = getAdminClient();
    const { data, error } = await db
      .from("learn_certificates")
      .select("*")
      .eq("verification_code", code)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const passPct = await passPctFor(db, data.path_id);
    return toRecord(data, passPct);
  } catch {
    return null;
  }
}

export type IssueCertificateInput = {
  recipientName: string;
  courseTitle: string;
  courseSlug: string;
  scorePct: number;
  checkpointsTotal: number;
  lessonsTotal: number;
};

/**
 * Issue the certificate for (user, course) — or return the existing one.
 * Best-effort: when the migration hasn't been applied the table is absent
 * and this returns null; the pass itself is still recorded, so the
 * certificate can be claimed later. Returns the verification code, or null
 * when nothing was (or could be) issued.
 */
export async function issueCertificate(
  db: DbClient,
  userId: string,
  pathId: string,
  input: IssueCertificateInput,
): Promise<string | null> {
  try {
    const { data, error } = await db
      .from("learn_certificates")
      .insert({
        user_id: userId,
        path_id: pathId,
        verification_code: randomUUID().replace(/-/g, ""),
        recipient_name: input.recipientName,
        course_title: input.courseTitle,
        course_slug: input.courseSlug,
        score_pct: input.scorePct,
        checkpoints_total: input.checkpointsTotal,
        lessons_total: input.lessonsTotal,
      })
      .select("verification_code")
      .single();
    if (!error && data) return data.verification_code;
    // Already issued (unique user,path): hand back the existing code.
    if (error && error.code === "23505") {
      const { data: existing } = await db
        .from("learn_certificates")
        .select("verification_code")
        .eq("user_id", userId)
        .eq("path_id", pathId)
        .maybeSingle();
      return existing?.verification_code ?? null;
    }
    if (error) throw error;
    return null;
  } catch {
    return null;
  }
}
