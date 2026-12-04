"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { Comment, CommentTarget } from "@/lib/db/comments";
import {
  addCommentAction,
  deleteCommentAction,
  resolveCommentAction,
} from "@/components/collab/actions";

/**
 * Comments on an analysis or a report — the review discussion.
 *
 * Any project member can comment; replies thread under their parent.
 * A thread can be marked resolved (on a report in review, resolving means
 * the point was addressed). Only the author, or an owner/admin, can delete
 * or resolve a comment — the server re-checks on every action.
 *
 * The card renders server-loaded comments (`initial`) and keeps a live copy
 * of the list: every write updates the live list at once — a post inserts
 * the saved comment, a delete removes the comment (and its replies), a
 * resolve flips the chip — and toasts, instead of leaving the old list on
 * screen until the refresh lands (2026-12-01 delete; 2026-12-02 post, D1:
 * the refresh alone did not surface a new comment until a hard reload).
 * The page refresh after each write still re-seeds the list from the
 * server, so the live copy never drifts from the truth.
 */
export function CommentsCard({
  targetType,
  targetId,
  initial,
  heading,
  /** Result lines the comment can link to (analysis detail only): each
   *  comment may name one, so the author sees exactly which number the
   *  question is about (shutdown re-run improvement, Yusuf). Reports
   *  pass none — their comments stay plain. */
  resultLines,
}: {
  targetType: CommentTarget;
  targetId: string;
  initial: Comment[];
  heading: string;
  resultLines?: { key: string; label: string; value: string; numericValue?: number; unit?: string }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  // Which result line this comment is about (analysis only) — the select
  // below the composer. Replies inherit the thread's link instead.
  const [resultKey, setResultKey] = useState<string>("");
  const resultLabelFor = (key: string | null | undefined) =>
    resultLines?.find((r) => r.key === key)?.label ?? null;
  const [pending, startTransition] = useTransition();
  // Which write is running — the transition's `pending` is shared across
  // post/reply/resolve/delete, so a bare `pending ? "Posting…"` would lie
  // on the Post button while a resolve runs. Track the kind (+ comment)
  // so each button names its own action.
  const [busy, setBusy] = useState<{ kind: "post" | "reply" | "resolve"; id?: string } | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  // Live list, seeded from the server-loaded `initial`. A delete filters the
  // comment out at once (see remove); the refresh after every write
  // re-seeds from the server, so the list never drifts from the truth.
  const [liveComments, setLiveComments] = useState<Comment[]>(initial);
  useEffect(() => setLiveComments(initial), [initial]);

  function refresh() {
    router.refresh();
  }

  function post(parentId: string | null, text: string, clear: () => void) {
    if (!text.trim()) return;
    setBusy({ kind: parentId ? "reply" : "post", id: parentId ?? undefined });
    // A top-level comment may link one result line; a reply inherits its
    // parent's link (shown on the thread, not re-picked per reply).
    const parent = parentId ? liveComments.find((c) => c.id === parentId) : null;
    const linkKey = parentId ? (parent?.resultKey ?? null) : resultKey || null;
    const linkLabel = parentId
      ? (parent?.resultLabel ?? null)
      : resultKey
        ? (resultLabelFor(resultKey) ?? null)
        : null;
    // Show the comment in the list at once, with a "Posting…" state, so
    // the author never stares at "No comments yet" while the write is in
    // flight and re-posts (shutdown chunk-1 improvement). The pending row
    // is replaced by the saved row on success and removed on failure.
    const pendingId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const pendingRow: Comment = {
      id: pendingId,
      targetType,
      targetId,
      authorId: "",
      authorName: null,
      body: text,
      parentId,
      resolvedAt: null,
      resolvedByName: null,
      createdAt: new Date().toISOString(),
      isMine: true,
      pending: true,
      resultKey: linkKey,
      resultLabel: linkLabel,
    };
    setLiveComments((cs) => [...cs, pendingRow]);
    startTransition(async () => {
      try {
        const res = await addCommentAction({
          targetType,
          targetId,
          body: text,
          parentId,
          resultKey: linkKey,
          resultLabel: linkLabel,
        });
        if (!res.ok) {
          setLiveComments((cs) => cs.filter((c) => c.id !== pendingId));
          toast.error("Could not post the comment", res.error);
          return;
        }
        clear();
        if (!parentId) setResultKey("");
        // Replace the pending row with the saved row (same position, real
        // id) instead of appending — the refresh still runs as the backup:
        // it re-seeds the list from the server, replacing this row with
        // the stored one (same id, no duplicate).
        setLiveComments((cs) => cs.map((c) => (c.id === pendingId ? res.comment : c)));
        toast.success(parentId ? "Reply posted" : "Comment posted");
        refresh();
      } finally {
        setBusy(null);
      }
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      try {
        const res = await deleteCommentAction(id);
        if (!res.ok) {
          toast.error("Could not delete the comment", res.error);
          return;
        }
        // Remove at once — the comment and its replies (the server cascades
        // replies via parent_id, so the local list must drop them too) — and
        // confirm with a toast instead of leaving the row until the refresh.
        setLiveComments((cs) => cs.filter((c) => c.id !== id && c.parentId !== id));
        toast.success("Comment deleted");
        refresh();
      } finally {
        // Close the dialog only once the delete has settled — while the
        // transition is pending the dialog shows "Deleting…" and blocks
        // dismissal, so closing here keeps it visible through the wait
        // (and still closes it on failure instead of leaving it stuck).
        setDeleteId(null);
      }
    });
  }

  function toggleResolved(id: string, resolved: boolean) {
    setBusy({ kind: "resolve", id });
    startTransition(async () => {
      try {
        const res = await resolveCommentAction(id, resolved);
        if (!res.ok) {
          toast.error("Could not update the comment", res.error);
          return;
        }
        // Flip the chip at once — same live-list contract as post/delete —
        // instead of leaving the old state until the refresh lands. The
        // resolver's name arrives with the refresh; until then the chip
        // reads "Resolved" without a byline.
        setLiveComments((cs) =>
          cs.map((c) =>
            c.id === id
              ? {
                  ...c,
                  resolvedAt: resolved ? new Date().toISOString() : null,
                  resolvedByName: resolved ? c.resolvedByName : null,
                }
              : c,
          ),
        );
        refresh();
      } finally {
        setBusy(null);
      }
    });
  }

  const top = liveComments.filter((c) => !c.parentId);
  const replies = (id: string) => liveComments.filter((c) => c.parentId === id);

  return (
    <section className="rounded-lg border border-border p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="chat" size={16} className="text-primary" /> {heading}
      </p>
      <p className="mt-1 text-xs text-muted">
        Visible to everyone in the workspace. On a report in review, this is where the
        review discussion happens — resolve a thread once the point is addressed.
      </p>

      {top.length === 0 ? (
        <p className="mt-3 text-sm text-faint">No comments yet. Start the discussion below.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {top.map((c) => (
            <CommentRow
              key={c.id}
              comment={c}
              replies={replies(c.id)}
              resultLines={resultLines}
              pending={pending}
              busy={busy}
              replyTo={replyTo}
              replyBody={replyBody}
              setReplyTo={setReplyTo}
              setReplyBody={setReplyBody}
              onReply={(text) => post(c.id, text, () => { setReplyBody(""); setReplyTo(null); })}
              onDelete={() => setDeleteId(c.id)}
              onResolve={(resolved) => toggleResolved(c.id, resolved)}
            />
          ))}
        </ul>
      )}

      <div className="mt-4">
        <label htmlFor="comment-body" className="sr-only">
          Add a comment
        </label>
        <textarea
          id="comment-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          maxLength={4000}
          placeholder="Add a comment…"
          className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
        />
        {resultLines && resultLines.length > 0 ? (
          <div className="mt-2 flex items-center gap-2">
            <label htmlFor="comment-result" className="shrink-0 text-xs text-muted">
              About a result:
            </label>
            <select
              id="comment-result"
              value={resultKey}
              onChange={(e) => setResultKey(e.target.value)}
              className="h-9 min-w-0 flex-1 rounded-md border border-border bg-surface px-2 text-sm outline-none focus:border-primary"
            >
              <option value="">Whole calculation</option>
              {resultLines.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label} — {r.value}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-faint">{body.length}/4000</span>
          <button
            type="button"
            disabled={pending || !body.trim()}
            onClick={() => post(null, body, () => setBody(""))}
            className="btn btn-primary h-8 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy?.kind === "post" ? (
              <>
                <Icon name="activity" size={13} className="animate-spin" /> Posting…
              </>
            ) : (
              "Post comment"
            )}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteId !== null}
        onClose={() => { if (!pending) setDeleteId(null); }}
        onConfirm={() => deleteId && remove(deleteId)}
        title="Delete this comment?"
        description="The comment and its replies are removed for everyone in the workspace."
        confirmLabel="Delete"
        busyLabel="Deleting…"
        tone="danger"
        pending={pending}
        icon="x"
      />
    </section>
  );
}

function CommentRow({
  comment,
  replies,
  resultLines,
  pending,
  busy,
  replyTo,
  replyBody,
  setReplyTo,
  setReplyBody,
  onReply,
  onDelete,
  onResolve,
}: {
  comment: Comment;
  replies: Comment[];
  resultLines?: { key: string; label: string; value: string; numericValue?: number; unit?: string }[];
  pending: boolean;
  /** Which write is running, so this row names its own action. */
  busy: { kind: "post" | "reply" | "resolve"; id?: string } | null;
  replyTo: string | null;
  replyBody: string;
  setReplyTo: (id: string | null) => void;
  setReplyBody: (v: string) => void;
  onReply: (text: string) => void;
  onDelete: () => void;
  onResolve: (resolved: boolean) => void;
}) {
  const date = new Date(comment.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  // The result line this comment is about — the stored label if the
  // analysis has since been re-run, else the live value from the page.
  const linked = comment.resultKey
    ? (resultLines?.find((r) => r.key === comment.resultKey) ?? null)
    : null;
  const linkText = linked
    ? `${linked.label} — ${linked.value}`
    : (comment.resultLabel ?? null);
  return (
    <li className="rounded-md border border-border px-3 py-2">
      {linkText ? (
        <p className="mb-1.5">
          <Chip variant="info">Re: {linkText}</Chip>
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">
          <span className="font-medium">
            {comment.pending ? "You" : (comment.authorName ?? "Project member")}
          </span>
          <span className="ml-2 text-xs text-faint">{date}</span>
          {comment.pending ? (
            <Chip variant="neutral">
              <span className="inline-flex items-center gap-1">
                <Icon name="activity" size={11} className="animate-spin" /> Posting…
              </span>
            </Chip>
          ) : null}
          {comment.resolvedAt ? (
            <Chip variant="verified">
              Resolved{comment.resolvedByName ? ` by ${comment.resolvedByName}` : ""}
            </Chip>
          ) : null}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={pending}
            onClick={() => onResolve(!comment.resolvedAt)}
            className="btn btn-soft h-7 px-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy?.kind === "resolve" && busy.id === comment.id ? (
              <>
                <Icon name="activity" size={13} className="animate-spin" />
                {comment.resolvedAt ? "Reopening…" : "Resolving…"}
              </>
            ) : comment.resolvedAt ? (
              "Reopen"
            ) : (
              "Resolve"
            )}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onDelete}
            className="btn btn-soft h-7 px-2 text-xs disabled:opacity-50"
            aria-label="Delete comment"
            title="Delete comment — only the author, or an owner/admin, can delete"
          >
            <Icon name="x" size={13} />
          </button>
        </div>
      </div>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{comment.body}</p>
      {replies.length > 0 ? (
        <ul className="mt-2 space-y-2 border-l-2 border-border pl-3">
          {replies.map((r) => (
            <li key={r.id}>
              <p className="text-sm">
                <span className="font-medium">{r.pending ? "You" : (r.authorName ?? "Project member")}</span>
                <span className="ml-2 text-xs text-faint">
                  {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </span>
                {r.pending ? (
                  <Chip variant="neutral">
                    <span className="inline-flex items-center gap-1">
                      <Icon name="activity" size={11} className="animate-spin" /> Posting…
                    </span>
                  </Chip>
                ) : null}
              </p>
              <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed">{r.body}</p>
            </li>
          ))}
        </ul>
      ) : null}
      {replyTo === comment.id ? (
        <div className="mt-2">
          <textarea
            value={replyBody}
            onChange={(e) => setReplyBody(e.target.value)}
            rows={2}
            maxLength={4000}
            placeholder="Reply…"
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <div className="mt-1 flex justify-end gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => { setReplyTo(null); setReplyBody(""); }}
              className="btn btn-soft h-7 px-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={pending || !replyBody.trim()}
              onClick={() => onReply(replyBody)}
              className="btn btn-primary h-7 px-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy?.kind === "reply" && busy.id === comment.id ? (
                <>
                  <Icon name="activity" size={13} className="animate-spin" /> Posting…
                </>
              ) : (
                "Reply"
              )}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => setReplyTo(comment.id)}
          className="mt-2 text-xs font-medium text-primary hover:underline disabled:opacity-50"
        >
          Reply
        </button>
      )}
    </li>
  );
}
