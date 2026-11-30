import "server-only";

import { getDbContext } from "@/lib/db/context";

/**
 * Comments on analyses and reports — the review discussion.
 *
 * Any workspace member can comment on any analysis or report in the
 * workspace. A comment can reply to another (parent_id) and can be marked
 * resolved (reports in review: resolving a thread records that the point
 * was addressed). Only the author, or an owner/admin, can delete or
 * resolve a comment. Bodies are capped at 4000 characters by the table.
 */

export type CommentTarget = "analysis" | "report";

export type Comment = {
  id: string;
  targetType: CommentTarget;
  targetId: string;
  authorId: string;
  authorName: string | null;
  body: string;
  parentId: string | null;
  resolvedAt: string | null;
  resolvedByName: string | null;
  createdAt: string;
  isMine: boolean;
};

export type SimpleWriteResult = { ok: true } | { ok: false; error: string };

const MAX_BODY = 4000;

export async function fetchComments(
  targetType: CommentTarget,
  targetId: string,
): Promise<Comment[]> {
  const { db, userId, workspaceId } = await getDbContext();
  const { data } = await db
    .from("comments")
    .select(
      "id, target_type, target_id, author_id, body, parent_id, resolved_at, resolved_by, created_at",
    )
    .eq("workspace_id", workspaceId)
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .order("created_at", { ascending: true });
  const rows = data ?? [];
  const ids = [...new Set(rows.flatMap((r) => [r.author_id, r.resolved_by]).filter(Boolean))] as string[];
  const names = new Map<string, string>();
  if (ids.length) {
    const { data: profiles } = await db.from("profiles").select("id, full_name").in("id", ids);
    for (const p of profiles ?? []) names.set(p.id, p.full_name ?? "A workspace member");
  }
  return rows.map((r) => ({
    id: r.id,
    targetType: r.target_type as CommentTarget,
    targetId: r.target_id,
    authorId: r.author_id,
    authorName: names.get(r.author_id) ?? null,
    body: r.body,
    parentId: r.parent_id,
    resolvedAt: r.resolved_at,
    resolvedByName: r.resolved_by ? (names.get(r.resolved_by) ?? null) : null,
    createdAt: r.created_at,
    isMine: r.author_id === userId,
  }));
}

export async function addComment(input: {
  targetType: CommentTarget;
  targetId: string;
  body: string;
  parentId?: string | null;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const { db, userId, workspaceId } = await getDbContext();
  const body = input.body.trim();
  if (!body) return { ok: false, error: "Write something first." };
  if (body.length > MAX_BODY) {
    return { ok: false, error: `Comments are capped at ${MAX_BODY} characters.` };
  }
  if (input.parentId) {
    const parent = await db
      .from("comments")
      .select("id")
      .eq("id", input.parentId)
      .eq("workspace_id", workspaceId)
      .eq("target_type", input.targetType)
      .eq("target_id", input.targetId)
      .maybeSingle();
    if (!parent.data) return { ok: false, error: "That comment no longer exists." };
  }
  const { data, error } = await db
    .from("comments")
    .insert({
      workspace_id: workspaceId,
      target_type: input.targetType,
      target_id: input.targetId,
      author_id: userId,
      body,
      parent_id: input.parentId ?? null,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: error?.message ?? "Could not save the comment." };
  return { ok: true, id: data.id };
}

export async function deleteComment(commentId: string): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const row = await db
    .from("comments")
    .select("author_id")
    .eq("id", commentId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!row.data) return { ok: false, error: "That comment no longer exists." };
  const mine = await db
    .from("memberships")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();
  const manager = mine.data?.role === "owner" || mine.data?.role === "admin";
  if (row.data.author_id !== userId && !manager) {
    return { ok: false, error: "Only the author, or an owner/admin, can delete a comment." };
  }
  const { error } = await db
    .from("comments")
    .delete()
    .eq("id", commentId)
    .eq("workspace_id", workspaceId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function resolveComment(
  commentId: string,
  resolved: boolean,
): Promise<SimpleWriteResult> {
  const { db, userId, workspaceId } = await getDbContext();
  const row = await db
    .from("comments")
    .select("author_id")
    .eq("id", commentId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!row.data) return { ok: false, error: "That comment no longer exists." };
  const mine = await db
    .from("memberships")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();
  const manager = mine.data?.role === "owner" || mine.data?.role === "admin";
  if (row.data.author_id !== userId && !manager) {
    return { ok: false, error: "Only the author, or an owner/admin, can resolve a comment." };
  }
  const { error } = await db
    .from("comments")
    .update({
      resolved_at: resolved ? new Date().toISOString() : null,
      resolved_by: resolved ? userId : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", commentId)
    .eq("workspace_id", workspaceId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
