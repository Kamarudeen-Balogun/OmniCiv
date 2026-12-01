import "server-only";
import { getDbContext } from "@/lib/db/context";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/db/database.types";
import type {
  ExamQuestion,
  ExamSubmittedAnswer,
  PerCourseExamResult,
} from "@/lib/learn/track-exam";

/**
 * Track exam attempts — read/write side.
 *
 * One row per (user, track, attempt 1..3). `questions` stores the drawn
 * attempt server-side, including answer keys and theory marking guides —
 * it is never sent wholesale to the client (the client gets the sanitised
 * view from lib/learn/track-exam.ts). `answers` stores the submitted
 * answers; `per_course` the per-course breakdown used for the fail
 * feedback ("revise these courses"). The table only exists once the owner
 * applies the migration; until then every read returns empty and starting
 * an exam is refused with a plain message — the course passes themselves
 * are still recorded, so nothing is lost.
 */
type DbClient = SupabaseClient<Database>;

export type StoredExamAttempt = {
  id: string;
  trackSlug: string;
  attemptNo: number;
  status: "in_progress" | "submitted" | "expired";
  questions: ExamQuestion[];
  answers: ExamSubmittedAnswer[];
  scorePct: number | null;
  passed: boolean;
  perCourse: PerCourseExamResult[];
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
};

function asQuestions(value: unknown): ExamQuestion[] {
  return Array.isArray(value) ? (value as ExamQuestion[]) : [];
}

function asAnswers(value: unknown): ExamSubmittedAnswer[] {
  return Array.isArray(value) ? (value as ExamSubmittedAnswer[]) : [];
}

function asPerCourse(value: unknown): PerCourseExamResult[] {
  return Array.isArray(value) ? (value as PerCourseExamResult[]) : [];
}

function toStored(row: Tables<"track_exam_attempts">): StoredExamAttempt {
  return {
    id: row.id,
    trackSlug: row.track_slug,
    attemptNo: row.attempt_no,
    status: row.status as StoredExamAttempt["status"],
    questions: asQuestions(row.questions),
    answers: asAnswers(row.answers),
    scorePct: row.score_pct,
    passed: row.passed,
    perCourse: asPerCourse(row.per_course),
    startedAt: row.started_at,
    expiresAt: row.expires_at,
    submittedAt: row.submitted_at,
  };
}

/** The learner's attempts for one track, oldest first. Empty until the migration is applied. */
export async function fetchTrackAttempts(trackSlug: string): Promise<StoredExamAttempt[]> {
  const { db, userId } = await getDbContext();
  try {
    const { data, error } = await db
      .from("track_exam_attempts")
      .select("*")
      .eq("user_id", userId)
      .eq("track_slug", trackSlug)
      .order("attempt_no", { ascending: true });
    if (error) throw error;
    return (data ?? []).map(toStored);
  } catch {
    return [];
  }
}

/** The learner's attempts across all tracks, oldest first. Empty until the migration is applied. */
export async function fetchAllTrackAttempts(): Promise<StoredExamAttempt[]> {
  const { db, userId } = await getDbContext();
  try {
    const { data, error } = await db
      .from("track_exam_attempts")
      .select("*")
      .eq("user_id", userId)
      .order("track_slug", { ascending: true })
      .order("attempt_no", { ascending: true });
    if (error) throw error;
    return (data ?? []).map(toStored);
  } catch {
    return [];
  }
}

/** One attempt by id, only when it belongs to the learner. */
export async function fetchTrackAttemptById(id: string): Promise<StoredExamAttempt | null> {
  const { db, userId } = await getDbContext();
  try {
    const { data, error } = await db
      .from("track_exam_attempts")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    return data ? toStored(data) : null;
  } catch {
    return null;
  }
}

export async function insertTrackAttempt(
  db: DbClient,
  userId: string,
  trackSlug: string,
  attemptNo: number,
  questions: ExamQuestion[],
  expiresAt: string,
): Promise<StoredExamAttempt | null> {
  try {
    const { data, error } = await db
      .from("track_exam_attempts")
      .insert({
        user_id: userId,
        track_slug: trackSlug,
        attempt_no: attemptNo,
        status: "in_progress",
        questions: questions as unknown as Database["public"]["Tables"]["track_exam_attempts"]["Row"]["questions"],
        answers: [],
        expires_at: expiresAt,
      })
      .select("*")
      .single();
    if (error) throw error;
    return data ? toStored(data) : null;
  } catch {
    return null;
  }
}

export async function updateTrackAttempt(
  db: DbClient,
  id: string,
  patch: {
    status: "submitted" | "expired";
    answers: ExamSubmittedAnswer[];
    scorePct: number;
    passed: boolean;
    perCourse: PerCourseExamResult[];
  },
): Promise<void> {
  const { error } = await db
    .from("track_exam_attempts")
    .update({
      status: patch.status,
      answers: patch.answers as unknown as Database["public"]["Tables"]["track_exam_attempts"]["Row"]["answers"],
      score_pct: patch.scorePct,
      passed: patch.passed,
      per_course: patch.perCourse as unknown as Database["public"]["Tables"]["track_exam_attempts"]["Row"]["per_course"],
      submitted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw new Error(`update track_exam_attempts: ${error.message}`);
}
