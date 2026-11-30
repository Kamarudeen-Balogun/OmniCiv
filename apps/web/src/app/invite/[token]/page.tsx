import Link from "next/link";
import type { Route } from "next";
import { getSessionUser } from "@/lib/supabase/server";
import { previewInvite } from "@/lib/db/members";
import { AcceptInviteButton } from "@/components/collab/AcceptInviteButton";

export const dynamic = "force-dynamic";

/**
 * Accept a workspace invite — /invite/<token>.
 *
 * Public (middleware lets /invite/ through without a session) so the link
 * works from an email. The preview shows which workspace and role the
 * invite is for; if you are signed out, sign in or create an account first
 * and you land back here. Accepting adds you to the workspace with the
 * invited role and marks the invite used — it cannot be accepted twice.
 */
export default async function InvitePage({ params }: { params: { token: string } }) {
  const preview = await previewInvite(params.token).catch(() => ({
    ok: false as const,
    error: "Could not load this invite. Try opening the link again.",
  }));
  const user = await getSessionUser().catch(() => null);

  if (!preview.ok) {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-lg border border-border bg-surface p-6 text-center">
        <h1 className="text-lg font-semibold">This invite is no longer valid</h1>
        <p className="text-sm text-muted">
          {preview.error ?? "It may have expired (invites last 7 days), been revoked, or already been used."}{" "}
          Ask a workspace owner or admin to send a fresh invite.
        </p>
        <Link href={"/" as Route} className="btn btn-primary inline-flex h-9 items-center px-4 text-sm">
          Go to OmniCiv
        </Link>
      </div>
    );
  }

  const role = preview.role ?? "member";
  const emailLine = preview.email ? ` (${preview.email})` : "";

  if (!user) {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-lg border border-border bg-surface p-6 text-center">
        <h1 className="text-lg font-semibold">You&rsquo;re invited to {preview.workspaceName}</h1>
        <p className="text-sm text-muted">
          You were invited to join as <strong className="text-text">{role}</strong>
          {emailLine}. Sign in or create an account to accept.
        </p>
        <Link
          href={`/login?next=/invite/${params.token}` as Route}
          className="btn btn-primary inline-flex h-9 items-center px-4 text-sm"
        >
          Sign in to accept
        </Link>
        <p className="text-xs text-faint">No account yet? The sign-in page also lets you create one.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-lg border border-border bg-surface p-6 text-center">
      <h1 className="text-lg font-semibold">Join {preview.workspaceName}</h1>
      <p className="text-sm text-muted">
        You were invited to join as <strong className="text-text">{role}</strong>
        {emailLine}. Accepting gives you access to the workspace&rsquo;s projects, analyses and reports.
      </p>
      <AcceptInviteButton token={params.token} />
      <p className="text-xs text-faint">
        Already a member? Accepting again is harmless — you stay a member with your current role.
      </p>
    </div>
  );
}
