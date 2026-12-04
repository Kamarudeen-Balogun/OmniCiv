"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { ProjectInvite, ProjectMember, ProjectMemberRole } from "@/lib/db/project-members";
import type { ProjectRole } from "@/lib/db/project-access";
import { publicAppUrl } from "@/lib/app-url";
import {
  changeProjectMemberRoleAction,
  inviteProjectMemberAction,
  removeProjectMemberAction,
  revokeProjectInviteAction,
} from "@/app/(app)/projects/[id]/actions";

/**
 * People on one project (project overview → side column).
 *
 * - Any project member can see the list. Only the project owner can invite,
 *   remove members or change roles (editor/viewer cannot invite).
 * - A viewer sees the project and comments; an editor also edits inputs,
 *   runs analyses, compiles reports and reviews.
 * - An invite is a link (7 days). Mail is best-effort: when it cannot be
 *   sent, the link is shown here so it can be shared another way.
 * - The owner can never remove themselves; the owner row has no remove
 *   button and no role switch.
 */
export function ProjectPeopleCard({
  projectSlug,
  members,
  invites,
  myRole,
  sharingReady,
  currentUserId,
}: {
  projectSlug: string;
  members: ProjectMember[];
  invites: ProjectInvite[];
  myRole: ProjectRole | null;
  sharingReady: boolean;
  currentUserId: string;
}) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ProjectMemberRole>("viewer");
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [inviteNote, setInviteNote] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // The transition's `pending` is shared across invite/remove/revoke/role,
  // so the invite button and the role row each track their own action for
  // an honest label — otherwise "Sending…" could show during a revoke.
  const [inviting, setInviting] = useState(false);
  const [roleChangingId, setRoleChangingId] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [revokeId, setRevokeId] = useState<string | null>(null);

  const canManage = myRole === "owner";

  function invite() {
    const trimmed = email.trim();
    if (!trimmed || inviting) return;
    setInviting(true);
    startTransition(async () => {
      try {
        const res = await inviteProjectMemberAction({ projectSlug, email: trimmed, role });
        if (!res.ok) {
          toast.error("Could not send the invite", res.error);
          return;
        }
        setEmail("");
        setInviteLink(res.link);
        setInviteNote(
          res.emailed
            ? "Invite email sent."
            : "No invite email could be sent — share the link below instead.",
        );
        toast.success("Invite created", res.emailed ? undefined : "Share the link — mail did not go out.");
      } finally {
        setInviting(false);
      }
    });
  }

  function remove(userId: string) {
    startTransition(async () => {
      const res = await removeProjectMemberAction({ projectSlug, targetUserId: userId });
      setRemoveId(null);
      if (!res.ok) toast.error("Could not remove the member", res.error);
      else toast.success("Member removed");
    });
  }

  function changeRole(userId: string, next: ProjectMemberRole) {
    if (roleChangingId) return;
    setRoleChangingId(userId);
    startTransition(async () => {
      try {
        const res = await changeProjectMemberRoleAction({ projectSlug, targetUserId: userId, role: next });
        if (!res.ok) toast.error("Could not change the role", res.error);
        else toast.success("Role updated");
      } finally {
        setRoleChangingId(null);
      }
    });
  }

  function revoke(id: string) {
    startTransition(async () => {
      const res = await revokeProjectInviteAction({ projectSlug, inviteId: id });
      setRevokeId(null);
      if (!res.ok) toast.error("Could not revoke the invite", res.error);
      else toast.success("Invite revoked");
    });
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(label);
    } catch {
      toast.error("Could not copy", "Select the link and copy it manually.");
    }
  }

  const removeTarget = members.find((m) => m.userId === removeId);
  const revokeTarget = invites.find((i) => i.id === revokeId);

  return (
    <div className="card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="users" size={16} className="text-primary" /> People
      </h2>
      <p className="mt-1 text-xs text-muted">
        Who can see this project. Viewers can see and comment; editors can also edit
        inputs, run analyses and review reports. Only the project owner invites.
      </p>

      {!sharingReady ? (
        <p className="mt-3 rounded-md border border-border bg-surface px-3 py-2 text-xs text-muted">
          Project sharing needs the pending database update — the owner applies the
          migration from Settings, then inviting works here.
        </p>
      ) : null}

      <ul className="mt-3 space-y-2">
        {members.map((m) => {
          const isSelf = m.userId === currentUserId;
          return (
            <li key={m.userId} className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {m.name ?? m.email ?? "Project member"}
                  {isSelf ? <span className="ml-2 text-xs font-normal text-faint">(you)</span> : null}
                </p>
                {m.email ? <p className="truncate text-xs text-muted">{m.email}</p> : null}
                {m.joinedAt ? (
                  <p className="mt-0.5 text-xs text-faint">
                    Joined {new Date(m.joinedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                {canManage && !isSelf && m.role !== "owner" ? (
                  <>
                    <select
                      value={m.role}
                      disabled={pending}
                      onChange={(e) => changeRole(m.userId, e.target.value as ProjectMemberRole)}
                      className="h-8 rounded-md border border-border bg-surface px-2 text-xs outline-none focus:border-primary disabled:opacity-50"
                      aria-label={`Role for ${m.name ?? m.email ?? "member"}`}
                    >
                      <option value="viewer">Viewer</option>
                      <option value="editor">Editor</option>
                    </select>
                    {roleChangingId === m.userId ? (
                      <span className="inline-flex items-center gap-1 text-xs text-muted">
                        <Icon name="activity" size={13} className="animate-spin" /> Updating…
                      </span>
                    ) : null}
                  </>
                ) : (
                  <Chip variant={m.role === "owner" ? "verified" : m.role === "editor" ? "info" : "neutral"}>
                    {m.role}
                  </Chip>
                )}
                {canManage && !isSelf && m.role !== "owner" ? (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setRemoveId(m.userId)}
                    className="btn btn-soft h-8 px-2 text-xs disabled:opacity-50"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {invites.length > 0 ? (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-xs font-semibold text-muted">Pending invites</p>
          <ul className="mt-2 space-y-2">
            {invites.map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm">{inv.email}</p>
                  <p className="text-xs text-faint">
                    {inv.role} · expires{" "}
                    {new Date(inv.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copy(`${publicAppUrl()}/invite/${inv.token}`, "Invite link copied")}
                    className="btn btn-soft h-7 px-2 text-xs"
                  >
                    <Icon name="copy" size={13} /> Copy link
                  </button>
                  {canManage ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => setRevokeId(inv.id)}
                      className="btn btn-soft h-7 px-2 text-xs disabled:opacity-50"
                    >
                      Revoke
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {canManage && sharingReady ? (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-xs font-semibold text-muted">Invite someone</p>
          <div className="mt-2 flex flex-col gap-2">
            <label htmlFor="invite-email" className="sr-only">
              Email address
            </label>
            <div className="relative min-w-0 flex-1">
              <Icon
                name="users"
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
              />
              <input
                id="invite-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="colleague@example.com"
                autoComplete="email"
                className="input h-9 pl-9 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as ProjectMemberRole)}
                className="h-9 rounded-md border border-border bg-surface px-2 text-sm outline-none focus:border-primary"
                aria-label="Role for the invite"
              >
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
              </select>
              <button
                type="button"
                disabled={pending || inviting || !email.trim()}
                onClick={invite}
                className="btn btn-primary h-9 flex-1 px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                {inviting ? (
                  <>
                    <Icon name="activity" size={15} className="animate-spin" /> Sending…
                  </>
                ) : (
                  "Send invite"
                )}
              </button>
            </div>
          </div>
          <p className="mt-1.5 text-xs text-faint">
            The invite link is valid for 7 days. A viewer can see and comment; an
            editor can also edit, run analyses and review.
          </p>
          {inviteLink ? (
            <div className="mt-3 rounded-md border border-border bg-surface px-3 py-2">
              <p className="text-xs text-muted">{inviteNote}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <code className="min-w-0 flex-1 break-all text-xs">{inviteLink}</code>
                <button
                  type="button"
                  onClick={() => copy(inviteLink, "Invite link copied")}
                  className="btn btn-soft h-7 shrink-0 px-2 text-xs"
                >
                  <Icon name="copy" size={13} /> Copy
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : canManage ? null : (
        <p className="mt-3 border-t border-border pt-3 text-xs text-faint">
          Only the project owner can invite people.
        </p>
      )}

      <ConfirmDialog
        open={removeId !== null}
        onClose={() => { if (!pending) setRemoveId(null); }}
        onConfirm={() => removeId && remove(removeId)}
        title="Remove this member?"
        description={
          removeTarget
            ? `${removeTarget.name ?? removeTarget.email ?? "This member"} will lose access to this project. Their past work stays, attributed to them.`
            : "This member will lose access to this project."
        }
        confirmLabel="Remove"
        busyLabel="Removing…"
        tone="danger"
        pending={pending}
        icon="users"
      />
      <ConfirmDialog
        open={revokeId !== null}
        onClose={() => { if (!pending) setRevokeId(null); }}
        onConfirm={() => revokeId && revoke(revokeId)}
        title="Revoke this invite?"
        description={
          revokeTarget
            ? `The invite to ${revokeTarget.email} stops working immediately.`
            : "This invite stops working immediately."
        }
        confirmLabel="Revoke"
        busyLabel="Revoking…"
        tone="danger"
        pending={pending}
        icon="x"
      />
    </div>
  );
}
