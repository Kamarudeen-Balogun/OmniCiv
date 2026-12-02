import "server-only";
import { randomUUID } from "crypto";
import { getDbContext } from "@/lib/db/context";
import { getAdminClient } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/db/database.types";
import { TRACK_EXAM_PASS_PCT } from "@/lib/learn/track-exam";
import type { TrackCertificateRecord } from "@/lib/learn/certificates";

/**
 * Track certificates — read/write side. Mirrors lib/db/certificates.ts.
 *
 * A track certificate is earned only when the student mastery-passes every
 * course test in the track AND passes the track exam (≥ 70%). Issuing is
 * idempotent — one row per (user, track) — so a retaken exam never creates
 * a second certificate and never changes the first: the row snapshots the
 * earner's name, the track title, the exam score and the course list at
 * issue time.
 *
 * Graceful degradation (the course-certificate pattern): the table only
 * exists once the owner applies the migration. Until then every read
 * returns empty/null and issuing reports "store-not-ready" — the exam pass
 * itself is still recorded in track_exam_attempts, so the certificate can
 * be claimed later. A missing table is the ONLY silent case: any other
 * issue failure is logged server-side and returned as `failed`, so the
 * claim path can say so plainly instead of blaming the migration.
 */
type DbClient = SupabaseClient<Database>;

const CODE_RE = /^[a-f0-9]{32}$/i;

function toRecord(row: Tables<"track_certificates">): TrackCertificateRecord {
  const courses = Array.isArray(row.courses)
    ? (row.courses as { slug: string; title: string }[])
    : [];
  return {
    id: row.id,
    userId: row.user_id,
    code: row.verification_code,
    recipientName: row.recipient_name,
    trackTitle: row.track_title,
    trackSlug: row.track_slug,
    examScorePct: row.exam_score_pct,
    courses,
    issuedAt: row.issued_at,
    passPct: TRACK_EXAM_PASS_PCT,
  };
}

/** The current learner's track certificates, newest first. Empty until the migration is applied. */
export async function fetchTrackCertificates(): Promise<TrackCertificateRecord[]> {
  const { db, userId } = await getDbContext();
  try {
    const { data, error } = await db
      .from("track_certificates")
      .select("*")
      .eq("user_id", userId)
      .order("issued_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map(toRecord);
  } catch {
    return [];
  }
}

/** How many track certificates the learner holds (for the hub + dashboard shelf). */
export async function countTrackCertificates(): Promise<number> {
  const { db, userId } = await getDbContext();
  try {
    const { count, error } = await db
      .from("track_certificates")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId);
    if (error) throw error;
    return count ?? 0;
  } catch {
    return 0;
  }
}

/** The current learner's certificate for one track, if issued. */
export async function fetchTrackCertificateForTrack(
  trackSlug: string,
): Promise<TrackCertificateRecord | null> {
  const { db, userId } = await getDbContext();
  try {
    const { data, error } = await db
      .from("track_certificates")
      .select("*")
      .eq("user_id", userId)
      .eq("track_slug", trackSlug)
      .maybeSingle();
    if (error) throw error;
    return data ? toRecord(data) : null;
  } catch {
    return null;
  }
}

/**
 * Public read: resolve a track certificate from its unguessable verification
 * code. The ONE read in this layer that bypasses workspace scoping — the code
 * is the authorization, exactly like a course certificate. Returns null for a
 * malformed or unknown code, so the verification page 404s.
 */
export async function fetchTrackCertificateByCode(
  code: string,
): Promise<TrackCertificateRecord | null> {
  if (!CODE_RE.test(code)) return null;
  try {
    const db = getAdminClient();
    const { data, error } = await db
      .from("track_certificates")
      .select("*")
      .eq("verification_code", code)
      .maybeSingle();
    if (error) throw error;
    return data ? toRecord(data) : null;
  } catch {
    return null;
  }
}

export type IssueTrackCertificateInput = {
  recipientName: string;
  trackTitle: string;
  trackSlug: string;
  examScorePct: number;
  courses: { slug: string; title: string }[];
};

/**
 * What issuing a track certificate can come back with.
 *
 * - `{ code }` — issued now, or already issued earlier (idempotent).
 * - `{ code: null, reason: "store-not-ready" }` — the table is absent
 *   (the migration hasn't been applied). Graceful: the exam pass itself
 *   is still recorded, so the certificate can be claimed later.
 * - `{ code: null, reason: "failed", message }` — a REAL database error
 *   (RLS denial, constraint, outage). This used to be swallowed and
 *   reported as "store isn't ready yet", which sent the owner chasing a
 *   migration that was already applied while the claim kept failing.
 *   The failure is logged server-side here and the caller surfaces a
 *   truthful message — never the store-not-ready one.
 */
export type IssueTrackCertificateResult =
  | { code: string; reason: "issued" }
  | { code: null; reason: "store-not-ready" }
  | { code: null; reason: "failed"; message: string };

/** True when a Supabase/Postgres error means "the table isn't there". */
function isStoreNotReady(error: { code?: string; message?: string }): boolean {
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = error.message ?? "";
  return /could not find the table|relation .* does not exist/i.test(msg);
}

/**
 * Issue the certificate for (user, track) — or return the existing one.
 * Idempotent — one row per (user, track) — so a retaken exam never creates
 * a second certificate and never changes the first: the row snapshots the
 * earner's name, the track title, the exam score and the course list at
 * issue time.
 *
 * Only a missing table is a silent no-op. Every other failure is logged
 * server-side and returned as `failed` so the claim path can say so
 * plainly instead of blaming the migration.
 */
export async function issueTrackCertificate(
  db: DbClient,
  userId: string,
  input: IssueTrackCertificateInput,
): Promise<IssueTrackCertificateResult> {
  try {
    const { data, error } = await db
      .from("track_certificates")
      .insert({
        user_id: userId,
        track_slug: input.trackSlug,
        verification_code: randomUUID().replace(/-/g, ""),
        recipient_name: input.recipientName,
        track_title: input.trackTitle,
        exam_score_pct: input.examScorePct,
        courses: input.courses as unknown as Database["public"]["Tables"]["track_certificates"]["Row"]["courses"],
      })
      .select("verification_code")
      .single();
    if (!error && data) return { code: data.verification_code, reason: "issued" };
    // Already issued (unique user,track): hand back the existing code.
    if (error && error.code === "23505") {
      const { data: existing } = await db
        .from("track_certificates")
        .select("verification_code")
        .eq("user_id", userId)
        .eq("track_slug", input.trackSlug)
        .maybeSingle();
      if (existing?.verification_code) return { code: existing.verification_code, reason: "issued" };
      return { code: null, reason: "failed", message: "certificate already issued but could not be read back" };
    }
    if (error) {
      if (isStoreNotReady(error)) return { code: null, reason: "store-not-ready" };
      console.error("[track-certificates] issue failed", {
        trackSlug: input.trackSlug,
        code: error.code,
        message: error.message,
      });
      return { code: null, reason: "failed", message: error.message };
    }
    return { code: null, reason: "failed", message: "certificate insert returned no row" };
  } catch (err) {
    const error = err as { code?: string; message?: string };
    if (error && (error.code === "42P01" || error.code === "PGRST205" || isStoreNotReady(error))) {
      return { code: null, reason: "store-not-ready" };
    }
    const message = err instanceof Error ? err.message : String(err);
    console.error("[track-certificates] issue threw", { trackSlug: input.trackSlug, message });
    return { code: null, reason: "failed", message };
  }
}
