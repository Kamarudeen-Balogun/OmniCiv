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
 * Accept a project invite (signed-in member). On success the member lands
 * on the project; the invite is marked used and cannot be accepted twice.
 */
export async function acceptInviteAction(token: string) {
  const res = await acceptProjectInvite(token);
  if (!res.ok) return res;
  revalidatePath("/", "layout");
  redirect(`/projects/${res.projectSlug}`);
}
