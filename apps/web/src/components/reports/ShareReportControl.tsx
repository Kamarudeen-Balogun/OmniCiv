"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { createShareLinkAction, revokeShareLinkAction } from "@/app/(app)/reports/actions";

/**
 * ShareReportControl — publish a report to an unguessable, revocable read-only
 * link (/r/<token>) anyone can open without a login, or revoke it. The link IS
 * the authorization (there is no other access check on the public route), so the
 * copy is explicit that anyone holding it can view.
 *
 * Access/presentation only: sharing never changes a section or a computed value —
 * the public page renders the exact same verified snapshot as this one, read-only.
 * Mirrors the sibling header controls (click-away backdrop + absolute panel).
 */
export function ShareReportControl({
  projectSlug,
  reportSlug,
  shareToken,
}: {
  projectSlug: string;
  reportSlug: string;
  shareToken: string | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState<string | null>(shareToken);
  const [busy, setBusy] = useState<null | "create" | "revoke">(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const [, start] = useTransition();

  // Reflect the server value if it changes under us; resolve the absolute origin
  // client-side so the copied link is a full, shareable URL.
  useEffect(() => setToken(shareToken), [shareToken]);
  useEffect(() => setOrigin(window.location.origin), []);

  const path = token ? `/r/${token}` : "";
  const url = token ? `${origin}${path}` : "";

  function create() {
    setError(null);
    setBusy("create");
    start(async () => {
      const res = await createShareLinkAction({ projectSlug, reportSlug });
      if (res.ok) {
        setToken(res.token);
        toast.success("Share link created", "Anyone with the link can view — read-only.");
        router.refresh();
      } else {
        setError(res.error);
        toast.error("Couldn’t create link", res.error);
      }
      setBusy(null);
    });
  }

  function revoke() {
    setError(null);
    setBusy("revoke");
    start(async () => {
      const res = await revokeShareLinkAction({ projectSlug, reportSlug });
      if (res.ok) {
        setToken(null);
        setCopied(false);
        toast.success("Share link revoked", "The public URL no longer works.");
        router.refresh();
      } else {
        setError(res.error);
        toast.error("Couldn’t revoke link", res.error);
      }
      setBusy(null);
    });
  }

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied");
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Couldn't copy — select the link and copy it manually.");
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="btn btn-soft h-10 text-sm"
        title={token ? "This report has a public read-only link" : "Publish a read-only link"}
      >
        <Icon name="external" size={16} />
        Share
        {token ? <span className="h-2 w-2 rounded-full bg-accent" title="Live link" /> : null}
        <Icon name="chevron-down" size={14} className="text-faint" />
      </button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute left-0 z-50 mt-1.5 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-border bg-surface shadow-lg fade-in sm:left-auto sm:right-0">
            <p className="border-b border-border px-3 py-2 text-xs font-medium text-faint">
              Read-only share link
            </p>
            <div className="p-3">
              {token ? (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <input
                      readOnly
                      value={url || path}
                      onFocus={(e) => e.currentTarget.select()}
                      className="mono min-w-0 flex-1 rounded-md border border-border bg-surface-2 px-2.5 py-1.5 text-xs text-muted"
                    />
                    <button
                      type="button"
                      onClick={copy}
                      className="btn btn-soft h-8 shrink-0 px-2.5 text-xs"
                      title="Copy link"
                    >
                      <Icon name={copied ? "check" : "copy"} size={14} />
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <p className="flex items-start gap-1.5 text-xs text-muted">
                    <Icon name="lock" size={13} className="mt-0.5 shrink-0 text-faint" />
                    Anyone with this link can view this report — read-only. No login, no editing.
                  </p>
                  <a
                    href={path}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-accent hover:underline"
                  >
                    <Icon name="external" size={13} /> Open shared view
                  </a>
                  <div className="border-t border-border pt-2.5">
                    <button
                      type="button"
                      onClick={revoke}
                      disabled={busy !== null}
                      className="btn btn-ghost h-8 px-2.5 text-xs text-danger hover:bg-danger/10 disabled:opacity-60"
                    >
                      <Icon name="x" size={14} /> {busy === "revoke" ? "Revoking…" : "Revoke link"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-muted">
                    Publish a read-only copy anyone can open with the link — no login. The link is
                    unguessable and you can revoke it anytime.
                  </p>
                  <button
                    type="button"
                    onClick={create}
                    disabled={busy !== null}
                    className="btn btn-primary h-9 w-full text-sm disabled:opacity-60"
                  >
                    <Icon name="external" size={15} />{" "}
                    {busy === "create" ? "Creating…" : "Create share link"}
                  </button>
                </div>
              )}
              {error ? <p className="mt-2 text-xs text-danger">{error}</p> : null}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
