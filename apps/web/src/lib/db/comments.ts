import "server-only";

import { getDbContext } from "@/lib/db/context";
import { getAdminClient } from "@/lib/supabase/admin";
import {
  notifyMembers,
  fetchProjectMemberList,
  fetchDisplayName,
  parseMentions,
  resolveCommentTarget,
} from "@/lib/db/notifications";
import { myProjectRole } from "@/lib/db/project-access";

/**
 * Comments on analyses and reports — the review discussion.
 *
 * Any project member can comment on any analysis or report in the project.
 * A comment can reply to another (parent_id) and can be marked resolved
 * (reports in review: resolving a thread records that the point was
 * addressed). Only the author, or the project owner / an editor, can delete
 * or resolve a comment. Bodies are capped at 4000 characters by the table.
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
  /** Result line this comment is about (e.g. M_max), when the author
   *  linked one — the label is snapshotted at post time so the link
   *  still reads if the analysis is re-run. Null for plain comments
   *  and for every comment written before the migration. */
  resultKey: string | null;
  resultLabel: string | null;
  /** Client-only: the row is still being posted — shown with a "Posting…"
   *  chip until the server answers (shutdown chunk-1 improvement: the
   *  posted comment must be visible in the list while it posts, not only
   *  after the save lands). Never set by the server. */
  pending?: boolean;
};

export type SimpleWriteResult = { ok: true } | { ok: false; error: string };

const MAX_BODY = 4000;

export async function fetchComments(
  targetType: CommentTarget,
  targetId: string,
): Promise<Comment[]> {
  const { db, userId } = await getDbContext();
  // Target id is a uuid — globally unique — so no workspace filter is
  // needed; RLS (project access) decides visibility.
  // The result-link columns arrive with migration 20261202120000: read
  // them when they exist, and fall back to the pre-migration column set
  // when they do not, so the card never breaks before the migration.
  const withLink = await db
    .from("comments")
    .select(
      "id, target_type, target_id, author_id, body, parent_id, resolved_at, resolved_by, created_at, result_key, result_label",
    )
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .order("created_at", { ascending: true });
  const data = withLink.error
    ? (
        await db
          .from("comments")
          .select(
            "id, target_type, target_id, author_id, body, parent_id, resolved_at, resolved_by, created_at",
          )
          .eq("target_type", targetType)
          .eq("target_id", targetId)
          .order("created_at", { ascending: true })
      ).data
    : withLink.data;
  const rows = (data ?? []) as {
    id: string;
    target_type: string;
    target_id: string;
    author_id: string;
    body: string;
    parent_id: string | null;
    resolved_at: string | null;
    resolved_by: string | null;
    created_at: string;
    result_key?: string | null;
    result_label?: string | null;
  }[];
  const ids = [...new Set(rows.flatMap((r) => [r.author_id, r.resolved_by]).filter(Boolean))] as string[];
  const names = new Map<string, string>();
  if (ids.length) {
    const { data: profiles } = await db.from("profiles").select("id, full_name").in("id", ids);
    for (const p of profiles ?? []) names.set(p.id, p.full_name ?? "A project member");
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
    resultKey: r.result_key ?? null,
    resultLabel: r.result_label ?? null,
  }));
}

export async function addComment(input: {
  targetType: CommentTarget;
  targetId: string;
  body: string;
  parentId?: string | null;
  /** Result line this comment is about (key + snapshot label). */
  resultKey?: string | null;
  resultLabel?: string | null;
}): Promise<{ ok: true; comment: Comment } | { ok: false; error: string }> {
  const { db, userId, workspaceId } = await getDbContext();
  const body = input.body.trim();
  if (!body) return { ok: false, error: "Write something first." };
  if (body.length > MAX_BODY) {
    return { ok: false, error: `Comments are capped at ${MAX_BODY} characters.` };
  }
  // The comment belongs to the target's project — resolve it first (also
  // the access check: an unresolvable target is not one you can see).
  const target = await resolveCommentTarget({
    targetType: input.targetType,
    targetId: input.targetId,
  });
  if (!target?.projectId) return { ok: false, error: "That analysis or report no longer exists." };
  const role = await myProjectRole(db, userId, target.projectId);
  if (!role) return { ok: false, error: "You do not have access to this project." };
  if (input.parentId) {
    const parent = await db
      .from("comments")
      .select("id")
      .eq("id", input.parentId)
      .eq("target_type", input.targetType)
      .eq("target_id", input.targetId)
      .maybeSingle();
    if (!parent.data) return { ok: false, error: "That comment no longer exists." };
  }
  const insertRow = {
    workspace_id: target.workspaceId ?? workspaceId,
    project_id: target.projectId,
    target_type: input.targetType,
    target_id: input.targetId,
    author_id: userId,
    body,
    parent_id: input.parentId ?? null,
    result_key: input.resultKey ?? null,
    result_label: input.resultLabel ?? null,
  };
  let { data, error } = await db.from("comments").insert(insertRow).select("id").single();
  if (error && /result_key|result_label/i.test(error.message)) {
    // Migration 20261202120000 not applied yet: the link columns don't
    // exist — save the comment without the link instead of failing it.
    ({ data, error } = await db
      .from("comments")
      .insert({ ...insertRow, result_key: undefined, result_label: undefined })
      .select("id")
      .single());
  }
  if (error || !data) return { ok: false, error: error?.message ?? "Could not save the comment." };
  // Notify, best-effort: the target owner hears about a new comment, the
  // parent author hears about a reply, and @mentioned members hear too.
  // The comment is already saved — a notification failure never fails it.
  await notifyComment({
    authorId: userId,
    targetType: input.targetType,
    targetId: input.targetId,
    body,
    parentId: input.parentId ?? null,
  });
  // Return the saved row as a Comment so the card can show it at once
  // (optimistic insert) instead of waiting on the post-write refresh —
  // the refresh alone did not surface a new comment until a hard reload
  // (shutdown test D1, 2026-12-02).
  return {
    ok: true,
    comment: {
      id: data.id,
      targetType: input.targetType,
      targetId: input.targetId,
      authorId: userId,
      authorName: await fetchDisplayName(userId),
      body,
      parentId: input.parentId ?? null,
      resolvedAt: null,
      resolvedByName: null,
      createdAt: new Date().toISOString(),
      isMine: true,
      resultKey: input.resultKey ?? null,
      resultLabel: input.resultLabel ?? null,
    },
  };
}

/**
 * Who hears about a new comment: the owner of the analysis/report (kind
 * "comment"), the author of the comment being replied to (kind
 * "comment_reply"), and any member named with @Name in the body (kind
 * "mention"). The actor never notifies themselves; one person gets at
 * most one row per comment, the most specific kind wins.
 */
async function notifyComment(input: {
  authorId: string;
  targetType: CommentTarget;
  targetId: string;
  body: string;
  parentId: string | null;
}): Promise<void> {
  const [target, actorName] = await Promise.all([
    resolveCommentTarget({
      targetType: input.targetType,
      targetId: input.targetId,
    }),
    fetchDisplayName(input.authorId),
  ]);
  if (!target?.projectId) return;
  const members = await fetchProjectMemberList(target.projectId);
  const mentioned = parseMentions(input.body, members);
  let parentAuthorId: string | null = null;
  if (input.parentId) {
    try {
      const admin = getAdminClient();
      const { data } = await admin
        .from("comments")
        .select("author_id")
        .eq("id", input.parentId)
        .maybeSingle();
      parentAuthorId = data?.author_id ?? null;
    } catch {
      parentAuthorId = null;
    }
  }
  const base = {
    workspaceId: target.workspaceId ?? "",
    actorId: input.authorId,
    actorName,
    targetTitle: target.title,
    targetType: input.targetType,
    targetId: input.targetId,
    projectId: target.projectId,
    link: target.link,
    bodyPreview: input.body,
  };
  // Most specific kind wins per recipient: mention > reply > comment.
  const kinds = new Map<string, "mention" | "comment_reply" | "comment">();
  const set = (id: string | null, kind: "mention" | "comment_reply" | "comment") => {
    if (!id || id === input.authorId) return;
    const rank = { mention: 3, comment_reply: 2, comment: 1 } as const;
    const current = kinds.get(id);
    if (!current || rank[kind] > rank[current]) kinds.set(id, kind);
  };
  set(target.ownerId, "comment");
  set(parentAuthorId, "comment_reply");
  for (const id of mentioned) set(id, "mention");
  for (const [kind, ids] of (["mention", "comment_reply", "comment"] as const).map(
    (k) => [k, [...kinds.entries()].filter(([, v]) => v === k).map(([id]) => id)] as const,
  )) {
    if (ids.length) await notifyMembers({ ...base, kind, recipientIds: ids });
  }
}

export async function deleteComment(commentId: string): Promise<SimpleWriteResult> {
  const { db, userId } = await getDbContext();
  const row = await db
    .from("comments")
    .select("author_id, project_id, target_type, target_id")
    .eq("id", commentId)
    .maybeSingle();
  if (!row.data) return { ok: false, error: "That comment no longer exists." };
  let projectId = row.data.project_id as string | null;
  if (!projectId) {
    const target = await resolveCommentTarget({
      targetType: row.data.target_type as CommentTarget,
      targetId: row.data.target_id,
    });
    projectId = target?.projectId ?? null;
  }
  const role = projectId ? await myProjectRole(db, userId, projectId) : null;
  const manager = role === "owner" || role === "editor";
  if (row.data.author_id !== userId && !manager) {
    return { ok: false, error: "Only the author, or the project owner / an editor, can delete a comment." };
  }
  const { error } = await db.from("comments").delete().eq("id", commentId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function resolveComment(
  commentId: string,
  resolved: boolean,
): Promise<SimpleWriteResult> {
  const { db, userId } = await getDbContext();
  const row = await db
    .from("comments")
    .select("author_id, project_id, target_type, target_id")
    .eq("id", commentId)
    .maybeSingle();
  if (!row.data) return { ok: false, error: "That comment no longer exists." };
  let projectId = row.data.project_id as string | null;
  if (!projectId) {
    const target = await resolveCommentTarget({
      targetType: row.data.target_type as CommentTarget,
      targetId: row.data.target_id,
    });
    projectId = target?.projectId ?? null;
  }
  const role = projectId ? await myProjectRole(db, userId, projectId) : null;
  const manager = role === "owner" || role === "editor";
  if (row.data.author_id !== userId && !manager) {
    return { ok: false, error: "Only the author, or the project owner / an editor, can resolve a comment." };
  }
  const { error } = await db
    .from("comments")
    .update({
      resolved_at: resolved ? new Date().toISOString() : null,
      resolved_by: resolved ? userId : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", commentId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
