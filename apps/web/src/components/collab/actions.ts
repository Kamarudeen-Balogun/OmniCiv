"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  addComment,
  deleteComment,
  resolveComment,
  type Comment,
  type CommentTarget,
} from "@/lib/db/comments";
import {
  fileCalculationReport,
  type CalculationReport,
} from "@/lib/db/calculation-reports";
import type { Json } from "@/lib/db/database.types";
import { acceptProjectInvite } from "@/lib/db/project-members";

export async function addCommentAction(input: {
  targetType: CommentTarget;
  targetId: string;
  body: string;
  parentId?: string | null;
  resultKey?: string | null;
  resultLabel?: string | null;
}): Promise<{ ok: true; comment: Comment } | { ok: false; error: string }> {
  const res = await addComment(input);
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

export async function deleteCommentAction(commentId: string) {
  const res = await deleteComment(commentId);
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

export async function resolveCommentAction(commentId: string, resolved: boolean) {
  const res = await resolveComment(commentId, resolved);
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

/**
 * File a calculation report (a user flags a saved calculation as wrong).
 * The report snapshots the exact calculation — module + engine version,
 * inputs, the result line — so an admin can reproduce it. Revalidates the
 * layout so the reporter's own list on the analysis page refreshes.
 */
export async function fileCalculationReportAction(input: {
  analysisId: string;
  projectSlug: string;
  analysisSlug: string;
  reason: string;
  note?: string | null;
  resultKey?: string | null;
  resultLabel?: string | null;
  resultValue?: number | null;
  resultUnit?: string | null;
  inputsDisplay?: { label: string; value: string }[] | null;
  moduleKey: string;
  moduleVersion?: string | null;
  engineVersion?: string | null;
  analysisTitle: string;
  inputPayload?: Json | null;
}): Promise<{ ok: true; report: CalculationReport } | { ok: false; error: string }> {
  const res = await fileCalculationReport(input);
  if (res.ok) revalidatePath("/", "layout");
  return res;
}

/**
 * Accept a project invite (signed-in member). On success the member lands
 * on the project; the invite is marked used and cannot be accepted twice.
 */
export async function acceptInviteAction(token: string) {
  const res = await acceptProjectInvite(token);
  if (!res.ok) return res;
  revalidatePath("/", "layout");
  redirect(`/projects/${res.projectSlug}`);
}
