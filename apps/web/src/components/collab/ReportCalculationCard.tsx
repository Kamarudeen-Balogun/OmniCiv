"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { fileCalculationReportAction } from "@/components/collab/actions";
import { fmtNum } from "@/lib/compute/what-if";
import {
  REPORT_REASONS,
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  type CalculationReport,
  type ReportReason,
} from "@/lib/calculation-reports";
import type { Json } from "@/lib/db/database.types";

const STATUS_CHIP: Record<CalculationReport["status"], "danger" | "info" | "verified"> = {
  open: "danger",
  investigating: "info",
  resolved: "verified",
};

const MAX_NOTE = 2000;

/**
 * Report a wrong calculation — the flag action on a saved analysis.
 *
 * The reporter picks what is wrong (one of five reasons), may name the
 * result line it concerns, and may add a note. Sending opens the shared
 * ConfirmDialog first (never a native dialog) so the report is deliberate.
 * The report snapshots the exact calculation — module + engine version,
 * inputs, analysis title — so an admin can reproduce it. Reports are
 * private: the reporter sees their own below with the admin's status, and
 * global admins see all of them in Settings. A report is never public
 * and never deleted; an admin resolves it with a note the reporter reads
 * here.
 */
export function ReportCalculationCard({
  analysisId,
  projectSlug,
  analysisSlug,
  moduleKey,
  moduleVersion,
  engineVersion,
  analysisTitle,
  inputPayload,
  resultLines,
  inputsDisplay,
  initial,
}: {
  analysisId: string;
  projectSlug: string;
  analysisSlug: string;
  moduleKey: string;
  moduleVersion: string | null;
  engineVersion: string | null;
  analysisTitle: string;
  inputPayload: Json | null;
  resultLines?: { key: string; label: string; value: string; numericValue?: number; unit?: string }[];
  /** The engine's own input rows ({label, value} with units) as shown on
   *  this analysis page — stored with the report so the admin sees units. */
  inputsDisplay?: { label: string; value: string }[];
  initial: CalculationReport[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [reason, setReason] = useState<ReportReason | "">("");
  const [resultKey, setResultKey] = useState<string>("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [liveReports, setLiveReports] = useState<CalculationReport[]>(initial);
  useEffect(() => setLiveReports(initial), [initial]);

  const resultLabelFor = (key: string | null | undefined) =>
    resultLines?.find((r) => r.key === key)?.label ?? null;

  function send() {
    if (!reason) {
      setError("Pick what is wrong with the calculation.");
      return;
    }
    setError(null);
    setConfirmOpen(true);
  }

  function confirmSend() {
    // Close-before-run was the bug (stale-buttons follow-up, 2026-12-04):
    // the dialog closed first, so its pending / busyLabel="Sending…"
    // never rendered. The dialog now stays open while the send runs and
    // closes in `finally`, after the action settles — the CommentsCard
    // delete pattern. The error, if any, still surfaces on the card.
    const picked = resultKey ? resultLines?.find((r) => r.key === resultKey) : undefined;
    const linkLabel = picked?.label ?? null;
    startTransition(async () => {
      try {
        const res = await fileCalculationReportAction({
          analysisId,
          projectSlug,
          analysisSlug,
          reason,
          note: note.trim() || null,
          resultKey: resultKey || null,
          resultLabel: linkLabel,
          resultValue: picked && typeof picked.numericValue === "number" ? picked.numericValue : null,
          resultUnit: picked && typeof picked.numericValue === "number" ? (picked.unit ?? null) : null,
          inputsDisplay: inputsDisplay && inputsDisplay.length > 0 ? inputsDisplay : null,
          moduleKey,
          moduleVersion,
          engineVersion,
          analysisTitle,
          inputPayload,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setLiveReports((rs) => [res.report, ...rs]);
        setReason("");
        setResultKey("");
        setNote("");
        toast.success("Report sent", "An admin will review this calculation.");
        router.refresh();
      } finally {
        setConfirmOpen(false);
      }
    });
  }

  return (
    <div id="report-calculation" className="rounded-lg border border-border p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Icon name="alert-triangle" size={16} className="text-primary" /> Think a number is wrong?
      </p>
      <p className="mt-1 text-sm text-muted">
        Report it and an admin will review the exact calculation — module{" "}
        {moduleVersion ? `${moduleKey} ${moduleVersion}` : moduleKey}
        {engineVersion ? `, engine ${engineVersion}` : ""}. Reports are private:
        only you and an admin see them, never anyone else.
      </p>

      <div className="mt-3 space-y-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">What is wrong?</span>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as ReportReason | "")}
            className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm"
            aria-label="What is wrong with the calculation?"
          >
            <option value="">Choose a reason…</option>
            {REPORT_REASONS.map((r) => (
              <option key={r} value={r}>
                {REPORT_REASON_LABELS[r]}
              </option>
            ))}
          </select>
        </label>

        {resultLines && resultLines.length > 0 ? (
          <label className="block">
            <span className="mb-1 block text-sm font-medium">
              Which number? <span className="font-normal text-muted">(optional)</span>
            </span>
            <select
              value={resultKey}
              onChange={(e) => setResultKey(e.target.value)}
              className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm"
              aria-label="Which result does this report concern?"
            >
              <option value="">The whole calculation</option>
              {resultLines.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label} — {r.value}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            Note <span className="font-normal text-muted">(optional)</span>
          </span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, MAX_NOTE))}
            rows={3}
            maxLength={MAX_NOTE}
            placeholder="Say what you expected, or what looks off…"
            className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
          />
        </label>

        {error ? <p className="text-sm text-danger">{error}</p> : null}

        <button
          type="button"
          onClick={send}
          disabled={pending}
          className="btn btn-primary h-11 px-4 text-sm disabled:opacity-60"
        >
          {pending ? "Sending…" : "Send report"}
        </button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirmSend}
        pending={pending}
        title="Send this report?"
        description={
          <>
            {reason ? REPORT_REASON_LABELS[reason] : ""}
            {resultKey && resultLabelFor(resultKey) ? ` — ${resultLabelFor(resultKey)}` : ""}
            {note.trim() ? ` — “${note.trim().slice(0, 120)}${note.trim().length > 120 ? "…" : ""}”` : ""}
            <br />
            <span className="text-muted">
              An admin will review this calculation. The report is private — only you and an
              admin see it.
            </span>
          </>
        }
        confirmLabel="Send report"
        busyLabel="Sending…"
        tone="primary"
        icon="alert-triangle"
      />

      {liveReports.length > 0 ? (
        <div className="mt-4 border-t border-border pt-3">
          <p className="text-sm font-medium">
            {liveReports.length === 1 ? "1 report on this calculation" : `${liveReports.length} reports on this calculation`}
          </p>
          <ul className="mt-2 space-y-3">
            {liveReports.map((r) => (
              <li key={r.id} className="rounded-lg border border-border p-3">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <Chip variant={STATUS_CHIP[r.status]}>{REPORT_STATUS_LABELS[r.status]}</Chip>
                  {/* The reason links to the report itself — the reporter
                      can click through to their own report (user,
                      2026-12-04). */}
                  <Link
                    href={`/settings/reports/${r.id}` as Route}
                    className="font-medium text-primary hover:underline"
                  >
                    {REPORT_REASON_LABELS[r.reason]}
                  </Link>
                  {r.resultLabel ? (
                    <span className="text-muted">
                      · {r.resultLabel}
                      {r.resultValue !== null
                        ? ` — ${fmtNum(r.resultValue)}${r.resultUnit ? ` ${r.resultUnit}` : ""}`
                        : ""}
                    </span>
                  ) : null}
                  <span className="text-faint">
                    · {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                </p>
                {r.note ? <p className="mt-1 text-sm text-muted">{r.note}</p> : null}
                {r.resolutionNote ? (
                  <p className="mt-1 text-sm">
                    <span className="font-medium">Admin: </span>
                    <span className="text-muted">{r.resolutionNote}</span>
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
