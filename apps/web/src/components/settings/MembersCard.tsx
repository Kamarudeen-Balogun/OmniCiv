"use client";

import { useState, useTransition } from "react";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { WorkspaceInvite, WorkspaceMember } from "@/lib/db/members";
import { publicAppUrl } from "@/lib/app-url";
import {
  changeMemberRoleAction,
  inviteMemberAction,
  removeMemberAction,
  revokeInviteAction,
} from "@/app/(app)/settings/actions";

/**
 * Workspace members + invites (Settings → Workspace).
 *
 * - Any member can see the list. Only owners and admins can invite or
 *   remove members; only the owner can change roles.
 * - An invite is a link (7 days). Mail is best-effort: when it cannot be
 *   sent, the link is shown here so it can be shared another way.
 * - The signed-in member can never remove or demote themselves, and the
 *   last owner can never be removed or demoted — the server enforces both.
 */
export function MembersCard({
  members,
  invites,
  currentUserId,
  canManage,
  isOwner,
}: {
  members: WorkspaceMember[];
  invites: WorkspaceInvite[];
  currentUserId: string;
  canManage: boolean;
  isOwner: boolean;
}) {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"member" | "admin">("member");
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [inviteNote, setInviteNote] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [revokeId, setRevokeId] = useState<string | null>(null);

  function invite() {
    const trimmed = email.trim();
    if (!trimmed) return;
    startTransition(async () => {
      const res = await inviteMemberAction({ email: trimmed, role });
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
    });
  }

  function remove(userId: string) {
    startTransition(async () => {
      const res = await removeMemberAction(userId);
      setRemoveId(null);
      if (!res.ok) toast.error("Could not remove the member", res.error);
      else toast.success("Member removed");
    });
  }

  function changeRole(userId: string, next: "member" | "admin") {
    startTransition(async () => {
      const res = await changeMemberRoleAction(userId, next);
      if (!res.ok) toast.error("Could not change the role", res.error);
      else toast.success("Role updated");
    });
  }

  function revoke(id: string) {
    startTransition(async () => {
      const res = await revokeInviteAction(id);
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
    <section className="card">
      <header className="border-b border-border px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="users" size={16} className="text-primary" /> Members
        </h2>
        <p className="mt-1 text-xs text-muted">
          Everyone in the workspace can see and comment on its work. Owners and admins
          can invite and remove members; only the owner can change roles.
        </p>
      </header>

      <ul className="divide-y divide-border">
        {members.map((m) => {
          const isSelf = m.isYou;
          return (
            <li key={m.userId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {m.name ?? m.email ?? "Workspace member"}
                  {isSelf ? <span className="ml-2 text-xs font-normal text-faint">(you)</span> : null}
                </p>
                {m.email ? <p className="truncate text-xs text-muted">{m.email}</p> : null}
                <p className="mt-0.5 text-xs text-faint">
                  Joined {new Date(m.joinedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isOwner && !isSelf && m.role !== "owner" ? (
                  <select
                    value={m.role}
                    disabled={pending}
                    onChange={(e) => changeRole(m.userId, e.target.value as "member" | "admin")}
                    className="h-8 rounded-md border border-border bg-surface px-2 text-xs outline-none focus:border-primary disabled:opacity-50"
                    aria-label={`Role for ${m.name ?? m.email ?? "member"}`}
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                ) : (
                  <Chip variant={m.role === "owner" ? "verified" : m.role === "admin" ? "info" : "neutral"}>
                    {m.role}
                  </Chip>
                )}
                {canManage && !isSelf ? (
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
        <div className="border-t border-border px-4 py-3">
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

      {canManage ? (
        <div className="border-t border-border px-4 py-3">
          <p className="text-xs font-semibold text-muted">Invite someone</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="invite-email" className="sr-only">
              Email address
            </label>
            <input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="colleague@example.com"
              autoComplete="email"
              className="h-9 min-w-0 flex-1 rounded-md border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "member" | "admin")}
              className="h-9 rounded-md border border-border bg-surface px-2 text-sm outline-none focus:border-primary"
              aria-label="Role for the invite"
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
            <button
              type="button"
              disabled={pending || !email.trim()}
              onClick={invite}
              className="btn btn-primary h-9 px-3 text-sm disabled:opacity-50"
            >
              Send invite
            </button>
          </div>
          <p className="mt-1.5 text-xs text-faint">
            The invite link is valid for 7 days. A member can see, comment and review;
            an admin can also invite and remove members.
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
      ) : (
        <p className="border-t border-border px-4 py-3 text-xs text-faint">
          Only owners and admins can invite members.
        </p>
      )}

      <ConfirmDialog
        open={removeId !== null}
        onClose={() => { if (!pending) setRemoveId(null); }}
        onConfirm={() => removeId && remove(removeId)}
        title="Remove this member?"
        description={
          removeTarget
            ? `${removeTarget.name ?? removeTarget.email ?? "This member"} will lose access to the workspace and its projects. Their past work stays, attributed to them.`
            : "This member will lose access to the workspace."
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
    </section>
  );
}
