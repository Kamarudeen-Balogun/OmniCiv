import Link from "next/link";
import type { Route } from "next";
import { getSessionUser } from "@/lib/supabase/server";
import { previewProjectInvite } from "@/lib/db/project-members";
import { AcceptInviteButton } from "@/components/collab/AcceptInviteButton";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Icon, type IconName } from "@/components/ui/Icon";

export const dynamic = "force-dynamic";

/**
 * Accept a project invite — /invite/<token>.
 *
 * Public (middleware lets /invite/ through without a session) so the link
 * works from an email. The preview shows which project and role the invite
 * is for; if you are signed out, sign in or create an account first and you
 * land back here. Accepting adds you to the project with the invited role
 * and marks the invite used — it cannot be accepted twice.
 *
 * Full public page, not a bare card: the same SiteHeader/SiteFooter chrome
 * as the landing page, with the accept card centered in the middle.
 */
export default async function InvitePage({ params }: { params: { token: string } }) {
  const preview = await previewProjectInvite(params.token).catch(() => ({
    ok: false as const,
    error: "Could not load this invite. Try opening the link again.",
  }));
  const user = await getSessionUser().catch(() => null);

  if (!preview.ok) {
    return (
      <InviteShell>
        <InviteCard icon="alert-triangle">
          <h1 className="text-xl font-semibold tracking-tight">This invite is no longer valid</h1>
          <p className="text-sm text-muted">
            {preview.error ?? "It may have expired (invites last 7 days), been revoked, or already been used."}{" "}
            Ask the project owner to send a fresh invite.
          </p>
          <Link
            href={"/" as Route}
            className="btn btn-primary inline-flex h-11 w-full items-center justify-center px-4 text-sm"
          >
            Go to OmniCiv
          </Link>
        </InviteCard>
      </InviteShell>
    );
  }

  const role = preview.role ?? "viewer";
  const emailLine = preview.email ? ` (${preview.email})` : "";

  if (!user) {
    return (
      <InviteShell>
        <InviteCard icon="users">
          <h1 className="break-words text-xl font-semibold tracking-tight">
            You&rsquo;re invited to {preview.projectName}
          </h1>
          <p className="text-sm text-muted">
            You were invited to join as <strong className="text-text">{role}</strong>
            {emailLine}. Sign in or create an account to accept.
          </p>
          <Link
            href={`/login?next=/invite/${params.token}` as Route}
            className="btn btn-primary inline-flex h-11 w-full items-center justify-center px-4 text-sm"
          >
            Sign in to accept
          </Link>
          <p className="text-xs text-faint">No account yet? The sign-in page also lets you create one.</p>
        </InviteCard>
      </InviteShell>
    );
  }

  return (
    <InviteShell>
      <InviteCard icon="users">
        <h1 className="break-words text-xl font-semibold tracking-tight">Join {preview.projectName}</h1>
        <p className="text-sm text-muted">
          You were invited to join as <strong className="text-text">{role}</strong>
          {emailLine}. Accepting gives you access to the project — its analyses, reports and datasets.
        </p>
        <AcceptInviteButton token={params.token} />
        <p className="text-xs text-faint">
          Already a member? Accepting again is harmless — you stay a member with your current role.
        </p>
      </InviteCard>
    </InviteShell>
  );
}

/**
 * Full-page public shell for the invite states: the platform header (logo
 * + public nav) on top, the card centered vertically and horizontally in the
 * middle, and the shared public footer with the platform links at the bottom.
 * Same SiteHeader/SiteFooter pair the landing page uses — no invented links.
 */
function InviteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 sm:py-14">
        <div className="w-full max-w-md">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}

/** Restyled accept card: icon medallion, larger padding, soft shadow. */
function InviteCard({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-6 text-center shadow-lg sm:p-8">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary-soft text-primary">
        <Icon name={icon} size={22} />
      </div>
      {children}
    </div>
  );
}
