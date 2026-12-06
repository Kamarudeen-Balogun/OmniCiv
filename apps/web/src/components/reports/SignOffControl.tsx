"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { ReportSignOff, SignOffEntry } from "@/components/compute/report-doc";
import {
  submitReportForReviewAction,
  markReportReviewedAction,
  approveReportAction,
  sealReportAction,
  sendReportBackAction,
  reopenReportAction,
  type SignOffWriteResult,
} from "@/app/(app)/reports/actions";
import { notifyReportStatus, reportStatusLabel } from "@/lib/reports/report-status";

export type DbReportStatus = "draft" | "in_review" | "approved" | "sealed";

/**
 * Sign-off — the report workflow card on the detail page.
 *
 * Draft → In review → Final (approved) → Sealed (locked), with the person
 * and the time recorded at each step. Approval requires a recorded review
 * first — the one step the workflow refuses. An approved report can still
 * be reopened for a correction, or sealed; a sealed report is locked — its
 * contents cannot be edited, recompiled or reopened, so it stands as the
 * citable record. Reopening an approved report clears every sign-off, so a
 * correction starts a fresh review round instead of carrying the old approval.
 * Every step is written to the audit trail (who, when, what changed).
 *
 * Sealing is the hard lock on the content; approval on its own is not.
 * The workflow records judgement, it doesn't gate the numbers — those are
 * the engine's.
 */
export function SignOffControl({
  projectSlug,
  reportSlug,
  dbStatus,
  signOff,
  permissions,
}: {
  projectSlug: string;
  reportSlug: string;
  dbStatus: DbReportStatus;
  signOff: ReportSignOff;
  /**
   * Who may review / approve, with the reason when a step is closed to the
   * signed-in member. When absent the buttons behave as before (the server
   * still enforces the rules on every step).
   */
  permissions?: {
    canReview: boolean;
    canApprove: boolean;
    reviewHint: string | null;
    approveHint: string | null;
    canSeal?: boolean;
    sealHint?: string | null;
  };
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Which direct step is running — the transition's `pending` is shared
  // with the ConfirmDialog steps, so the two direct buttons name their own
  // action instead of sharing a bare "Sending…".
  const [running, setRunning] = useState<"send" | "review" | null>(null);
  const [confirm, setConfirm] = useState<null | "approve" | "seal" | "send-back" | "reopen">(null);

  const input = { projectSlug, reportSlug };

  // The card keeps the state it shows locally, seeded from the server
  // props — a successful step applies the action's own fresh answer at
  // once instead of waiting on router.refresh() + the revalidated render
  // (which the service worker could serve stale — the 2026-12-01 live
  // check saw "Not yet reviewed" survive a hard reload). The refresh
  // still runs as a backup; props re-seed when the server render arrives.
  const [liveStatus, setLiveStatus] = useState<DbReportStatus>(dbStatus);
  const [liveSignOff, setLiveSignOff] = useState(signOff);
  useEffect(() => {
    setLiveStatus(dbStatus);
  }, [dbStatus]);
  useEffect(() => {
    setLiveSignOff(signOff);
  }, [signOff]);

  const run = (label: string, fn: () => Promise<SignOffWriteResult>, done: string, busyKey?: "send" | "review") => {
    setError(null);
    if (busyKey) setRunning(busyKey);
    startTransition(async () => {
      try {
        const res = await fn();
        if (!res.ok) {
          setError(res.error);
          toast.error(label, res.error);
          return;
        }
        // Apply the action's fresh answer at once — the card shows the
        // new state now, not after the refresh settles. The header badge
        // is a sibling server render, so it gets the same answer via the
        // report-status event and moves together with this card.
        if (res.signOff) setLiveSignOff(res.signOff);
        if (res.status) {
          setLiveStatus(res.status);
          notifyReportStatus(res.status);
        }
        setConfirm(null);
        toast.success(done);
        router.refresh();
      } catch {
        // A thrown error (network failure, timed-out action, server crash)
        // must never revert silently: the step did not happen, and the
        // member needs to know why instead of tapping again in the dark.
        const message = "Could not reach the server — check your connection and try again.";
        setError(message);
        toast.error(label, message);
      } finally {
        if (busyKey) setRunning(null);
      }
    });
  };

  // One wording for the status, shared with the header badge — the two
  // can never disagree about what a state is called.
  const stateLabel = reportStatusLabel(liveStatus);

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Icon name="award" size={16} className="text-primary" /> Sign-off
        </p>
        <Chip variant={liveStatus === "approved" || liveStatus === "sealed" ? "verified" : "assumption"}>
          {stateLabel}
        </Chip>
      </div>

      <dl className="mt-3 grid gap-2 sm:grid-cols-3">
        <SignOffSlot label="Prepared by" entry={liveSignOff.prepared} pending="—" />
        <SignOffReviewersSlot
          label="Reviewed by"
          entries={liveSignOff.reviewers ?? (liveSignOff.reviewed ? [liveSignOff.reviewed] : [])}
          pending="No review recorded"
        />
        <SignOffSlot label="Approved by" entry={liveSignOff.approved} pending="Not yet approved" />
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        {liveStatus === "draft" ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => run("Could not send for review", () => submitReportForReviewAction(input), "Sent for review", "send")}
            className="btn btn-primary h-9 text-xs disabled:cursor-not-allowed disabled:opacity-50"
          >
            {running === "send" ? (
              <>
                <Icon name="activity" size={14} className="animate-spin" /> Sending…
              </>
            ) : (
              <>
                <Icon name="arrow-right" size={14} /> Send for review
              </>
            )}
          </button>
        ) : null}
        {liveStatus === "in_review" ? (
          <>
            <button
              type="button"
              disabled={pending || (permissions && !permissions.canReview)}
              title={permissions?.reviewHint ?? "Mark this report as reviewed"}
              onClick={() => run("Could not mark as reviewed", () => markReportReviewedAction(input), "Marked as reviewed", "review")}
              className="btn btn-primary h-9 text-xs disabled:cursor-not-allowed disabled:opacity-50"
            >
              {running === "review" ? (
                <>
                  <Icon name="activity" size={14} className="animate-spin" /> Saving…
                </>
              ) : (
                <>
                  <Icon name="check" size={14} /> Mark as reviewed
                </>
              )}
            </button>
            <button
              type="button"
              disabled={pending || !liveSignOff.reviewed || (permissions && !permissions.canApprove)}
              title={
                permissions?.approveHint ??
                (liveSignOff.reviewed ? "Approve this report" : "Mark the report as reviewed first")
              }
              onClick={() => setConfirm("approve")}
              className="btn btn-soft h-9 text-xs disabled:opacity-50"
            >
              <Icon name="award" size={14} /> Approve
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirm("send-back")}
              className="btn btn-soft h-9 text-xs disabled:opacity-50"
            >
              <Icon name="arrow-left" size={14} /> Send back to draft
            </button>
          </>
        ) : null}
        {liveStatus === "approved" ? (
          <>
            <button
              type="button"
              disabled={pending || (permissions && !permissions.canSeal)}
              title={permissions?.sealHint ?? "Seal this report — lock its contents as the final record"}
              onClick={() => setConfirm("seal")}
              className="btn btn-primary h-9 text-xs disabled:opacity-50"
            >
              <Icon name="lock" size={14} /> Seal report
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirm("reopen")}
              className="btn btn-soft h-9 text-xs disabled:opacity-50"
            >
              <Icon name="refresh" size={14} /> Reopen for changes
            </button>
          </>
        ) : null}
        {liveStatus === "sealed" ? (
          <p className="flex items-center gap-2 text-sm font-medium">
            <Icon name="lock" size={15} className="text-primary" /> Sealed — locked
          </p>
        ) : null}
      </div>

      {liveStatus === "draft" ? (
        <p className="mt-2 text-xs text-faint">
          Send the report for review first — the review and approval steps appear once it is in
          review.
        </p>
      ) : null}
      {liveStatus === "in_review" && !liveSignOff.reviewed ? (
        <p className="mt-2 text-xs text-faint">Approval needs a recorded review first — mark the report as reviewed, then approve.</p>
      ) : null}
      {liveStatus === "in_review" && permissions?.reviewHint ? (
        <p className="mt-2 text-xs text-muted">{permissions.reviewHint}</p>
      ) : null}
      {liveStatus === "in_review" && liveSignOff.reviewed && permissions?.approveHint ? (
        <p className="mt-2 text-xs text-muted">{permissions.approveHint}</p>
      ) : null}
      {liveStatus === "approved" && permissions?.sealHint ? (
        <p className="mt-2 text-xs text-muted">{permissions.sealHint}</p>
      ) : null}
      {liveStatus === "sealed" ? (
        <p className="mt-2 text-xs text-faint">
          This report is sealed and locked — its contents cannot be edited, recompiled or reopened.
        </p>
      ) : null}
      {error ? <p className="mt-2 text-xs text-danger">{error}</p> : null}
      <p className="mt-3 text-xs text-faint">
        {liveStatus === "sealed"
          ? "Sealing is final — the audit trail keeps who sealed it and when."
          : "Every step is written to the audit trail with who did it and when. Reopening a final report clears the sign-off — a correction starts a fresh review round."}
      </p>

      <ConfirmDialog
        open={confirm === "approve"}
        onClose={() => { if (!pending) setConfirm(null); }}
        onConfirm={() => run("Could not approve", () => approveReportAction(input), "Report approved — Final")}
        title="Approve this report?"
        description="This marks the report Final. The approval is recorded with your name and the time, and written to the audit trail."
        confirmLabel="Approve"
        busyLabel="Approving…"
        tone="primary"
        pending={pending}
        error={error}
        icon="award"
      />
      <ConfirmDialog
        open={confirm === "seal"}
        onClose={() => { if (!pending) setConfirm(null); }}
        onConfirm={() => run("Could not seal", () => sealReportAction(input), "Report sealed — locked")}
        title="Seal this report?"
        description="Sealing locks the report — its contents cannot be edited, recompiled or reopened afterwards. Only seal a report you are ready to cite as final."
        confirmLabel="Seal report"
        busyLabel="Sealing…"
        tone="primary"
        pending={pending}
        error={error}
        icon="lock"
      />
      <ConfirmDialog
        open={confirm === "send-back"}
        onClose={() => { if (!pending) setConfirm(null); }}
        onConfirm={() => run("Could not send back", () => sendReportBackAction(input), "Sent back to draft")}
        title="Send this report back to draft?"
        description="The recorded review is cleared. The report goes back for rework and must be reviewed again before it can be approved."
        confirmLabel="Send back"
        busyLabel="Sending back…"
        tone="primary"
        pending={pending}
        error={error}
        icon="arrow-left"
      />
      <ConfirmDialog
        open={confirm === "reopen"}
        onClose={() => { if (!pending) setConfirm(null); }}
        onConfirm={() => run("Could not reopen", () => reopenReportAction(input), "Reopened as draft")}
        title="Reopen this final report?"
        description="The approval and review are cleared — a correction starts a fresh review round, and the old approval does not carry over."
        confirmLabel="Reopen"
        busyLabel="Reopening…"
        tone="primary"
        pending={pending}
        error={error}
        icon="refresh"
      />
    </div>
  );
}

function SignOffSlot({
  label,
  entry,
  pending,
}: {
  label: string;
  entry: SignOffEntry | null;
  pending: string;
}) {
  const date = entry?.dateISO
    ? new Date(entry.dateISO).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : null;
  return (
    <div className="rounded-md border border-border px-3 py-2">
      <dt className="text-xs text-faint">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium">
        {entry ? entry.name : <span className="text-faint">{pending}</span>}
      </dd>
      <dd className="text-xs text-muted">{entry ? (date ?? "date not recorded") : "—"}</dd>
    </div>
  );
}

/**
 * The Reviewed-by slot lists EVERY reviewer, earliest first — reviews
 * accumulate, so a second review appends a line instead of replacing the
 * first (R1, 2026-12-05). One reviewer renders exactly like the old single
 * slot; none renders the pending text.
 */
function SignOffReviewersSlot({
  label,
  entries,
  pending,
}: {
  label: string;
  entries: SignOffEntry[];
  pending: string;
}) {
  if (entries.length === 0) {
    return <SignOffSlot label={label} entry={null} pending={pending} />;
  }
  return (
    <div className="rounded-md border border-border px-3 py-2">
      <dt className="text-xs text-faint">
        {label}
        {entries.length > 1 ? ` (${entries.length})` : ""}
      </dt>
      <dd className="mt-0.5 space-y-1.5">
        {entries.map((entry, i) => (
          <div key={`${entry.name}-${entry.dateISO ?? i}`}>
            <p className="text-sm font-medium">{entry.name}</p>
            <p className="text-xs text-muted">
              {entry.dateISO
                ? new Date(entry.dateISO).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : "date not recorded"}
            </p>
          </div>
        ))}
      </dd>
    </div>
  );
}
