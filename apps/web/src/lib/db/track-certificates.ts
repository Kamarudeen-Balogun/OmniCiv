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
 * returns empty/null and issuing is a silent no-op — the exam pass itself
 * is still recorded in track_exam_attempts, so the certificate can be
 * claimed later.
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
 * Issue the certificate for (user, track) — or return the existing one.
 * Best-effort: when the migration hasn't been applied the table is absent
 * and this returns null; the exam pass itself is still recorded, so the
 * certificate can be claimed later. Returns the verification code, or null
 * when nothing was (or could be) issued.
 */
export async function issueTrackCertificate(
  db: DbClient,
  userId: string,
  input: IssueTrackCertificateInput,
): Promise<string | null> {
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
    if (!error && data) return data.verification_code;
    // Already issued (unique user,track): hand back the existing code.
    if (error && error.code === "23505") {
      const { data: existing } = await db
        .from("track_certificates")
        .select("verification_code")
        .eq("user_id", userId)
        .eq("track_slug", input.trackSlug)
        .maybeSingle();
      return existing?.verification_code ?? null;
    }
    if (error) throw error;
    return null;
  } catch {
    return null;
  }
}
